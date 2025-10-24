// src/views/ClassDiagramView.tsx
import React, { useCallback, useMemo, useState, useEffect, useRef } from "react";
import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    addEdge,
    useNodesState,
    useEdgesState,
    Handle,
    Position,
    MarkerType,
    type Connection,
    type NodeChange,
    type EdgeChange,
    type Viewport as RFViewport,
} from "reactflow";
import "reactflow/dist/style.css";
import { downloadEAxmi } from "../../../export/eaXmi.ts";
import ClassDiagramSidebar from "./ClassDiagramSideBar.tsx";
import ClassDiagramTopBar from "./ClassDiagramTopBar";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
    actualizarPizarra,
    obtenerPizarra,
    type PizarraContenido,
} from "../../../services/proyectos.ts";

/* =============================================
   1) Tipos y utilidades
============================================= */
export type RelationKind =
    | "association"
    | "aggregation"
    | "composition"
    | "inheritance"
    | "dependency";

export type ClassData = {
    label: string;
    attributes: string[];
    methods: string[];
};

// NUEVO: datos de edge
type WholeEnd = "source" | "target";
type EdgeData = {
    kind: RelationKind;
    wholeEnd?: WholeEnd;
    /** multiplicidades por extremo */
    multSrc?: string;
    multDst?: string;
};

const DEFAULT_CLASS = (): ClassData => ({
    label: "Clase",
    attributes: ["id: UUID"],
    methods: [],
});

const LS_KEY = "uml_rf_diagram_v1";

function uid(prefix = "id"): string {
    return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

/* Maps para Sidebar <-> EdgeData */
const dirToWhole = (dir: "src" | "dst"): WholeEnd => (dir === "src" ? "source" : "target");
const wholeToDir = (w: WholeEnd | undefined): "src" | "dst" => (!w || w === "source" ? "src" : "dst");

/* =============================================
   2) Estilos de relaciones UML (edges) dinámicos
============================================= */

// devuelve el paquete de estilo según el tipo + lado "whole"
function getRelationStyle(kind: RelationKind, wholeEnd: WholeEnd = "source") {
    switch (kind) {
        case "association":
            return { label: "Association" as const };

        case "aggregation": {
            // NOTA: ReactFlow no tiene rombo; usamos ArrowClosed como aproximación visual.
            const diamond = { type: MarkerType.ArrowClosed, width: 16, height: 16, color: "#333" } as const;
            return {
                label: "Aggregation",
                ...(wholeEnd === "source" ? { markerStart: diamond } : { markerEnd: diamond }),
                style: { strokeWidth: 2 },
            } as const;
        }

        case "composition": {
            // Mismo “rombo” visual aquí; la diferencia semántica la llevas en data.kind y en el export XMI.
            const diamond = { type: MarkerType.ArrowClosed, width: 16, height: 16, color: "#333" } as const;
            return {
                label: "Composition",
                ...(wholeEnd === "source" ? { markerStart: diamond } : { markerEnd: diamond }),
                style: { strokeWidth: 2 },
            } as const;
        }

        case "inheritance":
            return {
                label: "Inheritance",
                markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18, color: "#333" },
                style: { strokeWidth: 2 },
            } as const;

        case "dependency":
            return {
                label: "Dependency",
                animated: true,
                style: { strokeDasharray: "4 4" },
            } as const;
    }
}

// helpers de (re)hidratación
function withEdgeStyle(e: any) {
    const kind = (e?.data?.kind ?? "association") as RelationKind;
    const wholeEnd = (e?.data?.wholeEnd ?? "source") as WholeEnd;
    const pack = getRelationStyle(kind, wholeEnd);

    // 🔧 Importante: no sobrescribir label compuesto al rehidratar
    const { label: packLabel, ...packRest } = pack as any;

    return {
        ...e,
        // limpia props previas para evitar residuos
        markerStart: undefined,
        markerEnd: undefined,
        style: undefined,
        animated: undefined,
        ...packRest,
        label: e.label ?? packLabel, // dejamos el label existente si ya viene compuesto
    };
}
function rehydrateEdges(eds: any[]) {
    return (eds ?? []).map(withEdgeStyle);
}

/* =============================================
   3) Nodo custom: Clase UML
============================================= */
function ClassNode({ data, selected }: { data: ClassData; selected?: boolean }) {
    return (
        <div className={`rounded-xl border w-64 bg-white shadow ${selected ? "ring-2 ring-blue-500" : ""}`}>
            <div className="px-3 py-2 rounded-t-xl bg-blue-600 text-white font-semibold text-sm truncate">
                {data.label}
            </div>
            <div className="px-3 py-2 border-t text-xs">
                {data.attributes?.length ? (
                    data.attributes.map((a: string, i: number) => (
                        <div key={i} className="leading-5">+ {a}</div>
                    ))
                ) : (
                    <div className="italic text-gray-400">(sin atributos)</div>
                )}
            </div>
            <div className="px-3 py-2 border-t text-xs">
                {data.methods?.length ? (
                    data.methods.map((m: string, i: number) => (
                        <div key={i} className="leading-5"># {m}()</div>
                    ))
                ) : (
                    <div className="italic text-gray-400">(sin métodos)</div>
                )}
            </div>
            <Handle type="target" position={Position.Top} />
            <Handle type="source" position={Position.Bottom} />
            <Handle type="source" position={Position.Right} />
            <Handle type="target" position={Position.Left} />
        </div>
    );
}

// Visualización rápida: muestra [multSrc] label [multDst] mientras no uses custom edge
const VISUALIZE_MULT_IN_LABEL = true;
function composeEdgeLabel(base: string | undefined, d: EdgeData) {
    const left = d.multSrc ? `[${d.multSrc}]` : "";
    const right = d.multDst ? `[${d.multDst}]` : "";
    const center = base ?? "";
    return [left, center, right].filter(Boolean).join(" ").trim();
}

/* =============================================
   4) Vista principal (container)
============================================= */
export default function ClassDiagramView() {
    const { uuid } = useParams<{ uuid: string }>();

    // nodeTypes memoizado
    const nodeTypes = useMemo(() => ({ classNode: ClassNode }), []);

    // React Flow state
    const [nodes, setNodes, onNodesChangeRF] = useNodesState([
        {
            id: "usuario",
            type: "classNode",
            position: { x: 0, y: 0 },
            data: {
                label: "Usuario",
                attributes: ["id: UUID", "username: string", "correo: string"],
                methods: ["registrar", "login"],
            } as ClassData,
        },
        {
            id: "proyecto",
            type: "classNode",
            position: { x: 320, y: 120 },
            data: {
                label: "Proyecto",
                attributes: ["id: UUID", "nombre: string", "descripcion: string"],
                methods: ["crear", "actualizar"],
            } as ClassData,
        },
        {
            id: "archivo",
            type: "classNode",
            position: { x: 650, y: 240 },
            data: {
                label: "ArchivoPizarra",
                attributes: ["id: UUID", "contenidoJSON: json"],
                methods: ["guardar", "versionar"],
            } as ClassData,
        },
    ]);

    const [edges, setEdges, onEdgesChangeRF] = useEdgesState([
        {
            id: "e1",
            source: "usuario",
            target: "proyecto",
            label: "crea",
            data: { kind: "association", multSrc: "", multDst: "" } as EdgeData,
            ...getRelationStyle("association"),
        },
        {
            id: "e2",
            source: "proyecto",
            target: "archivo",
            label: "tiene",
            data: { kind: "composition", wholeEnd: "source", multSrc: "", multDst: "" } as EdgeData,
            ...getRelationStyle("composition", "source"),
        },
    ]);

    // UI + edición
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
    const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
    const [currentRelationKind, setCurrentRelationKind] = useState<RelationKind>("association");

    // Guardado/versión
    const [isDirty, setIsDirty] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
    const [diagramVersion, setDiagramVersion] = useState<number>(0);

    // Viewport
    const [viewport, setViewport] = useState<RFViewport>({ x: 0, y: 0, zoom: 1 });

    // Ref para canvas
    const canvasRef = useRef<HTMLDivElement | null>(null);

    // arriba del componente
    const PAD_Y = 40; // margen opcional
    function shiftNodesToPositiveY(nodes: any[]) {
        if (!Array.isArray(nodes) || nodes.length === 0) return nodes;
        const minY = Math.min(...nodes.map((n) => n?.position?.y ?? 0));
        if (minY < 0) {
            const delta = -minY + PAD_Y;
            return nodes.map((n) => ({
                ...n,
                position: { ...n.position, y: (n?.position?.y ?? 0) + delta },
            }));
        }
        return nodes;
    }

    /* ====== Cargar desde servidor (si hay uuid) o desde localStorage ====== */
    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                if (uuid) {
                    const contenido: PizarraContenido = await obtenerPizarra(uuid);
                    if (!mounted) return;

                    const uml = contenido.uml;
                    if (uml?.nodes && uml?.edges) {
                        const fixedNodes = shiftNodesToPositiveY(uml.nodes as any[]);
                        console.log("[PIZARRA] minY fix aplicado:", fixedNodes);
                        setNodes(fixedNodes);
                        setEdges(rehydrateEdges(uml.edges as any));
                        setDiagramVersion(uml.meta?.version ?? 0);
                    }

                    const vp = contenido.ui?.viewport as RFViewport | undefined;
                    if (vp) setViewport(vp);

                    setIsDirty(false);
                } else {
                    const saved = localStorage.getItem(LS_KEY);
                    if (saved) {
                        const { nodes: n, edges: e } = JSON.parse(saved);
                        if (n && e) {
                            setNodes(n);
                            setEdges(rehydrateEdges(e)); // 👈 importante
                        }
                    }
                }
            } catch (err) {
                console.error("No se pudo cargar la pizarra:", err);
            }
        })();
        return () => {
            mounted = false;
        };
    }, [uuid]);

    /* ====== Persistencia local (backup) ====== */
    const persistLocal = useCallback(() => {
        localStorage.setItem(LS_KEY, JSON.stringify({ nodes, edges }));
    }, [nodes, edges]);

    /* ====== Eventos RF + dirty ====== */
    const onNodesChange = useCallback(
        (changes: NodeChange[]) => {
            onNodesChangeRF(changes);
            setIsDirty(true);
        },
        [onNodesChangeRF]
    );

    // rehidrata tras cambios en edges por si un update borra estilos
    const onEdgesChange = useCallback(
        (changes: EdgeChange[]) => {
            onEdgesChangeRF(changes);
            setEdges((eds) => rehydrateEdges(eds));
            setIsDirty(true);
        },
        [onEdgesChangeRF]
    );

    const onConnect = useCallback(
        (connection: Connection) => {
            const id = uid("edge");
            const kind = currentRelationKind;
            // Por defecto, el “whole” del agregado/composición es el source
            const wholeEnd: WholeEnd = kind === "aggregation" || kind === "composition" ? "source" : "source";
            const pack = getRelationStyle(kind, wholeEnd);

            setEdges((eds) =>
                addEdge(
                    {
                        id,
                        ...connection,
                        // base label del tipo
                        label: pack.label,
                        data: { kind, wholeEnd, multSrc: "", multDst: "" } as EdgeData,
                        ...pack,
                    },
                    eds
                )
            );
            setIsDirty(true);
        },
        [setEdges, currentRelationKind]
    );

    const onSelectionChange = useCallback(
        ({ nodes: selNodes, edges: selEdges }: { nodes: any[]; edges: any[] }) => {
            setSelectedNodeId(selNodes?.[0]?.id ?? null);
            setSelectedEdgeId(selEdges?.[0]?.id ?? null);
        },
        []
    );

    const handleMoveEnd = useCallback((_evt: any, vp: RFViewport) => {
        setViewport(vp);
    }, []);

    /* ===== Helpers de edición ===== */
    const updateSelectedNode = useCallback(
        (updater: (data: ClassData) => ClassData) => {
            if (!selectedNodeId) return;
            setNodes((nds) => nds.map((n) => (n.id === selectedNodeId ? { ...n, data: updater(n.data as ClassData) } : n)));
            setIsDirty(true);
        },
        [selectedNodeId, setNodes]
    );

    const updateSelectedEdge = useCallback(
        (kind: RelationKind, newLabel?: string) => {
            if (!selectedEdgeId) return;
            setEdges((eds) =>
                rehydrateEdges(
                    eds.map((e) => {
                        if (e.id !== selectedEdgeId) return e;
                        const prevWhole = ((e.data as EdgeData)?.wholeEnd ?? "source") as WholeEnd;
                        const pack = getRelationStyle(kind, prevWhole);
                        const prevData = (e.data as EdgeData) ?? {};
                        const nextData: EdgeData = { ...prevData, kind }; // conserva wholeEnd y multiplicidades
                        const base = (newLabel ?? pack.label) as string;

                        return {
                            ...e,
                            data: nextData,
                            markerStart: undefined,
                            markerEnd: undefined,
                            style: undefined,
                            animated: undefined,
                            ...((pack as any) || {}),
                            // 🔧 poner label al final para no ser sobrescrito
                            label: VISUALIZE_MULT_IN_LABEL ? composeEdgeLabel(base, nextData) : base,
                        };
                    })
                )
            );
            setIsDirty(true);
        },
        [selectedEdgeId, setEdges]
    );

    // NUEVO: actualizar multiplicidades por extremo
    const onUpdateSelectedEdgeMultiplicity = useCallback(
        (dir: "src" | "dst", value: string) => {
            if (!selectedEdgeId) return;
            setEdges((eds) =>
                rehydrateEdges(
                    eds.map((e) => {
                        if (e.id !== selectedEdgeId) return e;
                        const d = (e.data as EdgeData) ?? { kind: "association" };
                        const nextData: EdgeData = {
                            ...d,
                            multSrc: dir === "src" ? value : d.multSrc,
                            multDst: dir === "dst" ? value : d.multDst,
                        };
                        const base = typeof e.label === "string" ? e.label : "";
                        return {
                            ...e,
                            data: nextData,
                            // 🔧 actualiza label compuesto (si está activo)
                            label: VISUALIZE_MULT_IN_LABEL ? composeEdgeLabel(base, nextData) : base,
                        };
                    })
                )
            );
            setIsDirty(true);
        },
        [selectedEdgeId, setEdges]
    );

    // NUEVO: setear orientación (radio en Sidebar)
    const onSetSelectedEdgeDir = useCallback(
        (dir: "src" | "dst") => {
            if (!selectedEdgeId) return;
            setEdges((eds) =>
                rehydrateEdges(
                    eds.map((e) => {
                        if (e.id !== selectedEdgeId) return e;
                        const kind = ((e.data as EdgeData)?.kind ?? "association") as RelationKind;
                        const wholeEnd = dirToWhole(dir);
                        const pack = getRelationStyle(kind, wholeEnd);
                        return {
                            ...e,
                            data: { ...(e.data as EdgeData), wholeEnd },
                            markerStart: undefined,
                            markerEnd: undefined,
                            style: undefined,
                            animated: undefined,
                            ...pack,
                            // label se mantiene (ya compuesto) por withEdgeStyle
                        };
                    })
                )
            );
            setIsDirty(true);
        },
        [selectedEdgeId, setEdges]
    );

    // NUEVO: invertir extremos (botón en Sidebar)
    const onFlipSelectedEdge = useCallback(() => {
        if (!selectedEdgeId) return;
        setEdges((eds) =>
            rehydrateEdges(
                eds.map((e) => {
                    if (e.id !== selectedEdgeId) return e;
                    const d = (e.data as EdgeData) ?? { kind: "association" };
                    const kind = (d.kind ?? "association") as RelationKind;
                    const prevWhole = (d.wholeEnd ?? "source") as WholeEnd;
                    // al invertir extremos, mantiene el “lado semántico” (whole) respecto al nuevo source/target
                    const newWhole: WholeEnd = prevWhole === "source" ? "target" : "source";
                    const pack = getRelationStyle(kind, newWhole);

                    const nextData: EdgeData = {
                        ...d,
                        wholeEnd: newWhole,
                        // swap multiplicidades
                        multSrc: d.multDst,
                        multDst: d.multSrc,
                    };

                    const base = typeof e.label === "string" ? e.label : "";

                    return {
                        ...e,
                        source: e.target,
                        target: e.source,
                        data: nextData,
                        markerStart: undefined,
                        markerEnd: undefined,
                        style: undefined,
                        animated: undefined,
                        ...pack,
                        // 🔧 label al final para preservar el compuesto
                        label: VISUALIZE_MULT_IN_LABEL ? composeEdgeLabel(base, nextData) : base,
                    };
                })
            )
        );
        setIsDirty(true);
    }, [selectedEdgeId, setEdges]);

    const addClassNode = useCallback(() => {
        const id = uid("class");
        setNodes((nds) => [
            ...nds,
            {
                id,
                type: "classNode",
                position: { x: 80 + nds.length * 40, y: 60 + nds.length * 30 },
                data: DEFAULT_CLASS(),
            },
        ]);
        setIsDirty(true);
    }, [setNodes]);

    const deleteSelection = useCallback(() => {
        if (selectedNodeId) {
            setEdges((eds) => eds.filter((e) => e.source !== selectedNodeId && e.target !== selectedNodeId));
            setNodes((nds) => nds.filter((n) => n.id !== selectedNodeId));
            setSelectedNodeId(null);
            setIsDirty(true);
            return;
        }
        if (selectedEdgeId) {
            setEdges((eds) => eds.filter((e) => e.id !== selectedEdgeId));
            setSelectedEdgeId(null);
            setIsDirty(true);
        }
    }, [selectedNodeId, selectedEdgeId, setNodes, setEdges]);

    /* ====== Atajos ====== */
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Delete" || e.key === "Backspace") deleteSelection();
            if (e.key === "s" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleSave();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [deleteSelection]); // handleSave via cierre

    /* ====== Guardar (backend) ====== */
    const handleSave = useCallback(async () => {
        try {
            if (!uuid) {
                persistLocal();
                setIsDirty(false);
                setLastSavedAt(new Date());
                toast.success("Diagrama guardado localmente ✅");
                return;
            }
            setIsSaving(true);

            const payload = {
                nodes: nodes.map((n) => ({
                    id: n.id,
                    type: n.type,
                    position: n.position,
                    data: n.data,
                    width: (n as any).width,
                    height: (n as any).height,
                })),
                edges: edges.map((e) => ({
                    id: e.id,
                    source: e.source,
                    target: e.target,
                    label: e.label,
                    data: e.data,
                })),
                meta: { tipo: "uml" },
                version: diagramVersion,
                ui: { viewport },
            };

            const resp = await actualizarPizarra(uuid, payload);

            setDiagramVersion(resp?.version ?? diagramVersion + 1);
            setIsDirty(false);
            setLastSavedAt(new Date());
            persistLocal();
            toast.success("Diagrama guardado ✅");
        } catch (err: any) {
            const status = err?.status || err?.response?.status;
            if (status === 409) {
                toast.error("Conflicto de versión: alguien más guardó cambios. Recarga o mergea.");
            } else {
                toast.error("No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.");
            }
            console.error("Error al guardar pizarra:", err);
        } finally {
            setIsSaving(false);
        }
    }, [uuid, nodes, edges, diagramVersion, viewport, persistLocal]);

    const handleExportEA = useCallback(() => {
        downloadEAxmi(nodes, edges, `diagram-ea-${uuid ?? "local"}.xmi`, "Mi Paquete UML", "Starter Class Diagram");
        toast.success("XMI (EA) exportado 🎉");
    }, [nodes, edges, uuid]);

    /* ====== Seleccionados (memo) ====== */
    const selectedNode = useMemo(() => nodes.find((n) => n.id === selectedNodeId), [nodes, selectedNodeId]);
    const selectedEdge = useMemo(() => edges.find((e) => e.id === selectedEdgeId), [edges, selectedEdgeId]);

    return (
        <div className="w-full h-screen flex flex-col">
            <ClassDiagramTopBar
                isSaving={isSaving}
                lastSavedAt={lastSavedAt}
                isDirty={isDirty}
                onSave={handleSave}
                onExportXMI={handleExportEA}
            />

            <div className="flex-1 flex overflow-hidden">
                {/* lienzo */}
                <div className="flex-1 h-full" ref={canvasRef}>
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onConnect={onConnect}
                        onSelectionChange={onSelectionChange}
                        onMoveEnd={handleMoveEnd}
                        nodeTypes={nodeTypes}
                        fitView
                    >
                        <Background />
                        <MiniMap />
                        <Controls />
                    </ReactFlow>
                </div>

                {/* herramientas */}
                <ClassDiagramSidebar
                    onAddClassNode={addClassNode}
                    onPersist={handleSave}
                    onDeleteSelection={deleteSelection}
                    currentRelationKind={currentRelationKind}
                    onChangeRelationKind={setCurrentRelationKind}
                    selectedNodeData={(selectedNode?.data as ClassData) ?? null}
                    onUpdateSelectedNode={updateSelectedNode}
                    selectedEdge={
                        selectedEdge
                            ? {
                                kind: ((selectedEdge.data as EdgeData)?.kind as RelationKind) ?? "association",
                                label: (selectedEdge.label as string) ?? "",
                                dir: wholeToDir((selectedEdge.data as EdgeData)?.wholeEnd),
                                // 👇 NUEVO
                                multSrc: (selectedEdge.data as EdgeData)?.multSrc ?? "",
                                multDst: (selectedEdge.data as EdgeData)?.multDst ?? "",
                            }
                            : null
                    }
                    onUpdateSelectedEdge={updateSelectedEdge}
                    // NUEVO: hooks de orientación
                    onSetSelectedEdgeDir={onSetSelectedEdgeDir}
                    onFlipSelectedEdge={onFlipSelectedEdge}
                    // NUEVO: multiplicidades
                    onUpdateSelectedEdgeMultiplicity={onUpdateSelectedEdgeMultiplicity}
                />
            </div>
        </div>
    );
}
