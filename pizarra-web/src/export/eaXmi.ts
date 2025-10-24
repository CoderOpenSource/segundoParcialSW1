// src/export/eaXmi.ts
// Exporta React Flow a XMI 2.1 (dialecto EA) SIN subcarpeta y SIN "Primitives".
// Coloca el diagrama dentro de un paquete raíz configurable y fija conectores con SOID/EOID.

import type { Edge, Node } from "reactflow";
import type { ClassData, RelationKind } from "../components/projects/diagram/ClassDiagramView";

// ---------- utils ----------
const xmlEsc = (s = "") =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const guid = () =>
    "xxxxxxxx_xxxx_4xxx_yxxx_xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16).toUpperCase();
    });

const EAID = (prefix: "EAID" | "EAPK") => `${prefix}_${guid()}`;

// Posición “real” de React Flow
function getRFPos(n: any) {
    return n?.positionAbsolute ?? n?.position ?? { x: 0, y: 0 };
}

// Offset para evitar negativos en EA
function computeOffset(nodes: any[]) {
    const xs = nodes.map(getRFPos).map((p) => p.x);
    const ys = nodes.map(getRFPos).map((p) => p.y);
    const minX = Math.min(...xs, 0);
    const minY = Math.min(...ys, 0);
    const pad = 120; // margen
    return { offX: (minX < 0 ? -minX : 0) + pad, offY: (minY < 0 ? -minY : 0) + pad };
}

/* ===== Tipos primitivos UML por href ===== */
const UML_PRIM_BASE = "http://schema.omg.org/spec/UML/2.1/uml.xml#";
const PRIM_MAP: Record<string, string> = {
    int: "Integer",
    integer: "Integer",
    smallint: "Integer",
    bigint: "Integer",
    number: "Real",
    float: "Real",
    double: "Real",
    decimal: "Real",
    real: "Real",
    string: "String",
    text: "String",
    varchar: "String",
    char: "String",
    boolean: "Boolean",
    bool: "Boolean",
    uint: "UnlimitedNatural",
    "unsigned int": "UnlimitedNatural",
    date: "String",
    datetime: "String",
    timestamp: "String",
    uuid: "String",
    json: "String",
};

function toUmlPrimitiveHref(t?: string): string | null {
    if (!t) return null;
    const key = t.trim().toLowerCase();
    const uml = PRIM_MAP[key];
    return uml ? UML_PRIM_BASE + uml : null;
}

// ====== Parseo de atributos ======
type ParsedAttr = {
    name: string;
    type?: string;
    visibility?: "public" | "private" | "protected";
    lower?: number;
    upper?: number | "*";
};

/** Soporta:
 *  "vis name: type", "name: type", "name[type]", "name[type] : type"
 *  multiplicidad como: [1], [0..1], [0..*], [*]
 */
function parseAttr(raw: string): ParsedAttr {
    let v: ParsedAttr["visibility"] | undefined;
    let txt = raw.trim();

    // vis (+ - #)
    if (/^[+\-#]/.test(txt)) {
        v = txt[0] === "+" ? "public" : txt[0] === "-" ? "private" : "protected";
        txt = txt.slice(1).trim();
    }

    // multiplicidad entre corchetes
    let lower: number | undefined;
    let upper: number | "*" | undefined;
    const multMatch = txt.match(/\[(.*?)\]/);
    if (multMatch) {
        const mult = multMatch[1].trim();
        if (mult === "*" || mult === "0..*" || mult === "..*" || mult === "1..*") {
            lower = mult.startsWith("1") ? 1 : 0;
            upper = "*";
        } else if (/^\d+$/.test(mult)) {
            lower = parseInt(mult, 10);
            upper = lower;
        } else if (/^\d+\s*\.\.\s*(\d+|\*)$/.test(mult)) {
            const [lo, up] = mult.split("..").map((s) => s.trim());
            lower = parseInt(lo, 10);
            upper = up === "*" ? "*" : parseInt(up, 10);
        }
        txt = txt.replace(/\[.*?\]/, "").trim();
    }

    // "name : type"
    const i = txt.indexOf(":");
    if (i < 0) return { name: txt, visibility: v, lower, upper };
    return {
        name: txt.slice(0, i).trim(),
        type: txt.slice(i + 1).trim(),
        visibility: v,
        lower,
        upper,
    };
}

// ---------- export principal ----------
export function exportToEAxmi(
    nodes: Node<ClassData>[],
    edges: Edge[],
    opts?: { modelName?: string; packageName?: string; diagramName?: string; classW?: number; classH?: number }
): string {
    const modelName = opts?.modelName ?? "EA_Model";
    const packageName = opts?.packageName ?? "UML Export";
    const diagramName = opts?.diagramName ?? "Starter Class Diagram";
    const W = opts?.classW ?? 180;
    const H = opts?.classH ?? 110;

    // Normalización global (coordenadas ≥ 0)
    const { offX, offY } = computeOffset(nodes as any);

    // IDs
    const pkgRoot = EAID("EAPK");
    const classIds = new Map<string, string>();
    nodes.forEach((n) => classIds.set(n.id, EAID("EAID")));

    // mapas
    const byName = new Map<string, Node<ClassData>>();
    nodes.forEach((n) => byName.set((n.data?.label ?? "").trim().toLowerCase(), n));

    // diagram UIDs por shape
    const duidByClassId = new Map<string, string>();

    // UML packaged elements (clases + relaciones)
    const umlClasses: string[] = [];
    const umlAssocAndRels: string[] = [];

    // bloques de extensión
    const extElements: string[] = [];
    const extConnectors: string[] = [];
    const diagramElements: string[] = [];

    // ----- clases -----
    nodes.forEach((n, idx) => {
        const id = classIds.get(n.id)!;
        const name = xmlEsc(n.data?.label || `Clase_${idx + 1}`);

        const ownedAttrs = (n.data?.attributes ?? [])
            .map(parseAttr)
            .filter((a) => a.name)
            .map((a) => {
                const attId = EAID("EAID");
                const vis = a.visibility ?? "private";

                // Referencia de tipo
                let typeXML = "";
                if (a.type) {
                    const t = a.type.trim();
                    const clsNode = byName.get(t.toLowerCase());
                    if (clsNode) {
                        typeXML = `<type xmi:idref="${classIds.get(clsNode.id)}"/>`;
                    } else {
                        const href = toUmlPrimitiveHref(t);
                        if (href) typeXML = `<type xmi:type="uml:PrimitiveType" href="${href}"/>`;
                    }
                }

                // multiplicidad (opcional)
                let multXML = "";
                if (a.lower !== undefined || a.upper !== undefined) {
                    const lower = a.lower ?? 1;
                    const upper = a.upper ?? 1;
                    const loId = EAID("EAID");
                    const upId = EAID("EAID");
                    multXML = `
        <lowerValue xmi:type="uml:LiteralInteger" xmi:id="${loId}" value="${lower}"/>${
                        upper === "*"
                            ? `\n        <upperValue xmi:type="uml:LiteralUnlimitedNatural" xmi:id="${upId}" value="*"/>`
                            : `\n        <upperValue xmi:type="uml:LiteralInteger" xmi:id="${upId}" value="${upper}"/>`
                    }`;
                }

                return `      <ownedAttribute xmi:type="uml:Property" xmi:id="${attId}" name="${xmlEsc(
                    a.name
                )}" visibility="${vis}" isStatic="false" isReadOnly="false" isDerived="false" isOrdered="false" isUnique="true" isDerivedUnion="false">
        ${typeXML}${multXML}
      </ownedAttribute>`;
            })
            .join("\n");

        umlClasses.push(
            `    <packagedElement xmi:type="uml:Class" xmi:id="${id}" name="${name}" visibility="public">
${ownedAttrs}
    </packagedElement>`
        );

        // extension -> element (en paquete raíz)
        extElements.push(
            `      <element xmi:idref="${id}" xmi:type="uml:Class" name="${name}" scope="public">
        <model package="${pkgRoot}" tpos="0" ea_localid="${Math.floor(Math.random() * 900) + 60}" ea_eleType="element"/>
        <properties isSpecification="false" sType="Class" nType="0" scope="public"/>
        <project author="" version="1.0" phase="1.0"/>
        <extendedProperties tagged="0" package_name="${xmlEsc(packageName)}"/>
        <links></links>
      </element>`
        );

        // geometría
        const p = getRFPos(n);
        const L = Math.round(p.x + offX);
        const T = Math.round(p.y + offY);
        const R = L + W;
        const B = T + H;

        const duid = guid().slice(0, 8);
        duidByClassId.set(id, duid);

        diagramElements.push(
            `          <element geometry="Left=${L};Top=${T};Right=${R};Bottom=${B};" subject="${id}" seqno="${
                idx + 1
            }" style="ImageID=0;DUID=${duid};"/>`
        );
    });

    // ===== helpers de conectores en extensión/diagrama =====
    function pushConnectorExt(
        aid: string,
        src: string,
        dst: string,
        eaType: "Association" | "Aggregation" | "Composition" | "Generalization" | "Dependency",
        name: string,
        opts?: { aggSource?: "none" | "shared" | "composite"; aggTarget?: "none" | "shared" | "composite" }
    ) {
        const connLocalId = Math.floor(Math.random() * 900) + 60;
        const aggSource = opts?.aggSource ?? "none";
        const aggTarget = opts?.aggTarget ?? "none";

        const base = `      <connector xmi:idref="${aid}" name="${name}">
        <source xmi:idref="${src}">
          <model type="Class"/>
          <role visibility="Public" targetScope="instance"/>
          <type aggregation="${aggSource}" containment="Unspecified"/>
          <modifiers isOrdered="false" changeable="none" isNavigable="false"/>
          <style value="Union=0;Derived=0;AllowDuplicates=0;Owned=0;Navigable=Unspecified;"/>
        </source>
        <target xmi:idref="${dst}">
          <model type="Class"/>
          <role visibility="Public" targetScope="instance"/>
          <type aggregation="${aggTarget}" containment="Unspecified"/>
          <modifiers isOrdered="false" changeable="none" isNavigable="false"/>
          <style value="Union=0;Derived=0;AllowDuplicates=0;Owned=0;Navigable=Unspecified;"/>
        </target>
        <model ea_localid="${connLocalId}"/>
        <properties ea_type="${eaType}" direction="Unspecified"/>
        <modifiers isRoot="false" isLeaf="false"/>
        <appearance linemode="3" linecolor="-1" linewidth="0" headStyle="0" lineStyle="0"/>
        <labels/>
        <extendedProperties virtualInheritance="0"/>
      </connector>`;

        extConnectors.push(base);

        // enlaces en elementos (para navegador de EA)
        extElements.forEach((txt, i) => {
            if (txt.includes(`xmi:idref="${src}"`) || txt.includes(`xmi:idref="${dst}"`)) {
                extElements[i] = txt.replace(
                    /<links>\s*<\/links>/,
                    `<links>\n          <${eaType} xmi:id="${aid}" start="${src}" end="${dst}"/>\n        </links>`
                );
            }
        });

        // anclaje en diagrama
        const sDuid = duidByClassId.get(src) ?? guid().slice(0, 8);
        const eDuid = duidByClassId.get(dst) ?? guid().slice(0, 8);
        diagramElements.push(
            `          <element geometry="SX=0;SY=0;EX=0;EY=0;EDGE=2;Path=;" subject="${aid}" style="Mode=3;SOID=${sDuid};EOID=${eDuid};Color=-1;LWidth=0;Hidden=0;"/>`
        );
    }

    // ----- relaciones -----

    // helper: lee wholeEnd desde el edge
    function getWholeEnd(e: Edge): "source" | "target" {
        const raw = (e as any)?.data?.wholeEnd;
        return raw === "target" ? "target" : "source";
    }

    function addAssociation(
        e: Edge,
        label = "Association",
        aggregation: "none" | "shared" | "composite" = "none"
    ) {
        const src = classIds.get(e.source)!;
        const dst = classIds.get(e.target)!;
        const aid = EAID("EAID");
        const endSrc = `EAID_src_${guid().slice(0, 8)}`;
        const endDst = `EAID_dst_${guid().slice(0, 8)}`;
        const name = xmlEsc(String(e.label ?? label));

        const whole = getWholeEnd(e); // ← "source" | "target"

        // UML: aggregation en el extremo del "todo" elegido
        const aggSrcUml = whole === "source" ? aggregation : "none";
        const aggDstUml = whole === "target" ? aggregation : "none";

        umlAssocAndRels.push(
            `    <packagedElement xmi:type="uml:Association" xmi:id="${aid}" name="${name}" visibility="public">
      <memberEnd xmi:idref="${endDst}"/>
      <ownedEnd xmi:type="uml:Property" xmi:id="${endDst}" visibility="public" association="${aid}" aggregation="${aggDstUml}">
        <type xmi:idref="${dst}"/>
      </ownedEnd>
      <memberEnd xmi:idref="${endSrc}"/>
      <ownedEnd xmi:type="uml:Property" xmi:id="${endSrc}" visibility="public" association="${aid}" aggregation="${aggSrcUml}">
        <type xmi:idref="${src}"/>
      </ownedEnd>
    </packagedElement>`
        );

        // EXT: pon aggregation en source/target según el whole
        const eaType =
            aggregation === "shared" ? "Aggregation" : aggregation === "composite" ? "Composition" : "Association";
        const aggSource = whole === "source" ? aggregation : "none";
        const aggTarget = whole === "target" ? aggregation : "none";

        pushConnectorExt(aid, src, dst, eaType, name, { aggSource, aggTarget });
    }

    function addGeneralization(e: Edge) {
        // specific (subclase) = source; general (superclase) = target
        const specific = classIds.get(e.source)!;
        const general = classIds.get(e.target)!;
        const gid = EAID("EAID");
        const name = xmlEsc(String(e.label ?? "Generalization"));

        umlAssocAndRels.push(
            `    <packagedElement xmi:type="uml:Generalization" xmi:id="${gid}" specific="${specific}" general="${general}"/>`
        );

        pushConnectorExt(gid, specific, general, "Generalization", name);
    }

    function addDependency(e: Edge) {
        // client = source; supplier = target
        const client = classIds.get(e.source)!;
        const supplier = classIds.get(e.target)!;
        const did = EAID("EAID");
        const name = xmlEsc(String(e.label ?? "Dependency"));

        umlAssocAndRels.push(
            `    <packagedElement xmi:type="uml:Dependency" xmi:id="${did}" client="${client}" supplier="${supplier}"/>`
        );

        pushConnectorExt(did, client, supplier, "Dependency", name);
    }

    // Mapea tus kinds a constructores correctos
    for (const e of edges) {
        const kind = (e.data?.kind ?? "association") as RelationKind;

        if (kind === "inheritance") {
            addGeneralization(e);
        } else if (kind === "dependency") {
            addDependency(e);
        } else if (kind === "composition") {
            addAssociation(e, e.label ? String(e.label) : "Composition", "composite");
        } else if (kind === "aggregation") {
            addAssociation(e, e.label ? String(e.label) : "Aggregation", "shared");
        } else {
            addAssociation(e, e.label ? String(e.label) : "Association", "none");
        }
    }

    // ----- UML model -----
    const umlModel = `<?xml version="1.0" encoding="windows-1252"?>
<xmi:XMI xmi:version="2.1" xmlns:uml="http://schema.omg.org/spec/UML/2.1" xmlns:xmi="http://schema.omg.org/spec/XMI/2.1">
  <xmi:Documentation exporter="Enterprise Architect" exporterVersion="6.5"/>
  <uml:Model xmi:type="uml:Model" name="${xmlEsc(modelName)}" visibility="public">
    <packagedElement xmi:type="uml:Package" xmi:id="${pkgRoot}" name="${xmlEsc(packageName)}" visibility="public">
${umlClasses.join("\n")}
${umlAssocAndRels.join("\n")}
    </packagedElement>
  </uml:Model>`;

    // ----- xmi:Extension -----
    const diagramId = EAID("EAID");
    const extension = `
  <xmi:Extension extender="Enterprise Architect" extenderID="6.5">
    <elements>
      <element xmi:idref="${pkgRoot}">
        <packageproperties/>
        <paths/>
      </element>
${extElements.join("\n")}
    </elements>
    <connectors>
${extConnectors.join("\n")}
    </connectors>
    <profiles/>
    <diagrams>
      <diagram xmi:id="${diagramId}">
        <model package="${pkgRoot}" owner="${pkgRoot}"/>
        <properties name="${xmlEsc(diagramName)}" type="Logical"/>
        <project author="" version="1.0"/>
        <elements>
${diagramElements.join("\n")}
        </elements>
      </diagram>
    </diagrams>
  </xmi:Extension>
</xmi:XMI>`;

    return umlModel + extension;
}

// ---------- helper descarga ----------
export function downloadEAxmi(
    nodes: Node<ClassData>[],
    edges: Edge[],
    name = "diagram-ea.xmi",
    packageName = "UML Export",
    diagramName = "Starter Class Diagram"
) {
    const xml = exportToEAxmi(nodes, edges, { modelName: "EA_Model", packageName, diagramName });
    const blob = new Blob([xml], { type: "application/xml;charset=windows-1252" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
}
