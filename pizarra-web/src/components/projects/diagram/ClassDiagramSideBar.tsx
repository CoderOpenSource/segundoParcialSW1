import React, { useMemo, useState, useEffect } from "react";
import type { RelationKind, ClassData } from "./ClassDiagramView";

/* === Edge UI ext === */
type EdgeUI = {
    kind: RelationKind;
    label: string;
    dir?: "src" | "dst";
    /** NUEVO: multiplicidades */
    multSrc?: string;
    multDst?: string;
};

type Props = {
    onAddClassNode: () => void;
    onDeleteSelection: () => void;

    currentRelationKind: RelationKind;
    onChangeRelationKind: (k: RelationKind) => void;

    selectedNodeData: ClassData | null;
    onUpdateSelectedNode: (updater: (d: ClassData) => ClassData) => void;

    selectedEdge: EdgeUI | null;
    onUpdateSelectedEdge: (kind: RelationKind, newLabel?: string) => void;

    /** Opcionales existentes */
    onSetSelectedEdgeDir?: (dir: "src" | "dst") => void;
    onFlipSelectedEdge?: () => void;

    /** NUEVO: actualizar multiplicidades por extremo */
    onUpdateSelectedEdgeMultiplicity?: (dir: "src" | "dst", value: string) => void;
};

/* ===================== Atributos: parse/serialize ===================== */
type AttrUI = { name: string; type: string };

function parseAttr(s: string): AttrUI {
    const idx = s.indexOf(":");
    if (idx >= 0) {
        const name = s.slice(0, idx).trim();
        const type = s.slice(idx + 1).trim();
        return { name, type };
    }
    return { name: s.trim(), type: "" };
}

function serializeAttr(a: AttrUI): string {
    return a.type ? `${a.name.trim()}: ${a.type.trim()}` : a.name.trim();
}

/* ===================== Modal Atributo ===================== */
const TYPE_OPTIONS = [
    "string",
    "text",
    "number",
    "int",
    "float",
    "decimal",
    "boolean",
    "date",
    "datetime",
    "uuid",
    "json",
    "binary",
    "Otro…",
];

type AttrModalProps = {
    open: boolean;
    initial?: AttrUI;
    onClose: () => void;
    onConfirm: (attr: AttrUI) => void;
};

function AttributeModal({ open, onClose, onConfirm, initial }: AttrModalProps) {
    const [name, setName] = useState(initial?.name ?? "");
    const [typeChoice, setTypeChoice] = useState<string>(() => {
        const t = (initial?.type ?? "").toLowerCase();
        if (!t) return TYPE_OPTIONS[0];
        return TYPE_OPTIONS.includes(t) ? t : "Otro…";
    });
    const [customType, setCustomType] = useState(() => {
        const t = initial?.type ?? "";
        return TYPE_OPTIONS.includes(t.toLowerCase()) ? "" : t;
    });

    useEffect(() => {
        setName(initial?.name ?? "");
        const t = (initial?.type ?? "").toLowerCase();
        if (!t) {
            setTypeChoice(TYPE_OPTIONS[0]);
            setCustomType("");
        } else if (TYPE_OPTIONS.includes(t)) {
            setTypeChoice(t);
            setCustomType("");
        } else {
            setTypeChoice("Otro…");
            setCustomType(initial?.type ?? "");
        }
    }, [initial]);

    const effectiveType = typeChoice === "Otro…" ? customType.trim() : typeChoice;

    function handleConfirm() {
        if (!name.trim()) return;
        onConfirm({ name: name.trim(), type: effectiveType });
        onClose();
    }

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center"
            role="dialog"
            aria-modal="true"
            onKeyDown={(e) => {
                if (e.key === "Escape") onClose();
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleConfirm();
                e.stopPropagation();
            }}
        >
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border p-4">
                <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-sm">{initial ? "Editar atributo" : "Añadir atributo"}</h4>
                    <button
                        className="text-gray-500 hover:text-gray-700 rounded-md px-2 py-1"
                        onClick={onClose}
                        aria-label="Cerrar"
                    >
                        ✕
                    </button>
                </div>

                <div className="space-y-3">
                    <div>
                        <label className="block text-xs text-gray-600 mb-1">Nombre</label>
                        <input
                            autoFocus
                            className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="ej. username"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onKeyDown={(e) => e.stopPropagation()}
                        />
                        <p className="text-[11px] text-gray-500 mt-1">Solo el nombre — no escribas “: tipo”.</p>
                    </div>

                    <div>
                        <label className="block text-xs text-gray-600 mb-1">Tipo</label>
                        <div className="grid grid-cols-2 gap-2">
                            <select
                                className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                value={typeChoice}
                                onChange={(e) => setTypeChoice(e.target.value)}
                                onKeyDown={(e) => e.stopPropagation()}
                            >
                                {TYPE_OPTIONS.map((t) => (
                                    <option key={t} value={t}>
                                        {t}
                                    </option>
                                ))}
                            </select>

                            {typeChoice === "Otro…" && (
                                <input
                                    className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="ej. Email, Money, BigInt…"
                                    value={customType}
                                    onChange={(e) => setCustomType(e.target.value)}
                                    onKeyDown={(e) => e.stopPropagation()}
                                />
                            )}
                        </div>
                    </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
          <span className="text-[11px] text-gray-500">
            Atajo: <kbd className="px-1 rounded border">Ctrl/⌘</kbd> + <kbd className="px-1 rounded border">Enter</kbd>
          </span>
                    <div className="flex gap-2">
                        <button className="px-3 py-2 text-sm rounded-lg border hover:bg-gray-50" onClick={onClose}>
                            Cancelar
                        </button>
                        <button
                            className="px-3 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                            onClick={handleConfirm}
                            disabled={!name.trim()}
                        >
                            Guardar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ===================== Sidebar ===================== */
export default function ClassDiagramSidebar({
                                                onAddClassNode,
                                                onDeleteSelection,
                                                currentRelationKind,
                                                onChangeRelationKind,
                                                selectedNodeData,
                                                onUpdateSelectedNode,
                                                selectedEdge,
                                                onUpdateSelectedEdge,
                                                /** opcionales */
                                                onSetSelectedEdgeDir,
                                                onFlipSelectedEdge,
                                                /** NUEVO */
                                                onUpdateSelectedEdgeMultiplicity,
                                            }: Props) {
    const [attrModalOpen, setAttrModalOpen] = useState(false);
    const [attrEditIndex, setAttrEditIndex] = useState<number | null>(null);

    const attrInitial: AttrUI | undefined = useMemo(() => {
        if (attrEditIndex == null || !selectedNodeData) return undefined;
        const raw = selectedNodeData.attributes[attrEditIndex];
        return parseAttr(raw);
    }, [attrEditIndex, selectedNodeData]);

    function addAttribute(a: AttrUI) {
        onUpdateSelectedNode((d) => ({
            ...d,
            attributes: [...(d.attributes || []), serializeAttr(a)],
        }));
    }

    function updateAttributeAt(index: number, a: AttrUI) {
        onUpdateSelectedNode((d) => {
            const next = [...(d.attributes || [])];
            if (index >= 0 && index < next.length) {
                next[index] = serializeAttr(a);
            }
            return { ...d, attributes: next };
        });
    }

    function removeAttribute(i: number) {
        onUpdateSelectedNode((d) => {
            const next = [...(d.attributes || [])];
            next.splice(i, 1);
            return { ...d, attributes: next };
        });
    }

    function moveAttribute(i: number, dir: -1 | 1) {
        onUpdateSelectedNode((d) => {
            const arr = [...(d.attributes || [])];
            const j = i + dir;
            if (j < 0 || j >= arr.length) return d;
            [arr[i], arr[j]] = [arr[j], arr[i]];
            return { ...d, attributes: arr };
        });
    }

    return (
        <div className="w-80 h-full border-l bg-white/90 backdrop-blur p-3 flex flex-col gap-3">
            <h3 className="font-semibold text-sm">Herramientas UML</h3>

            {/* Botones principales */}
            <div className="flex gap-2">
                <button className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm" onClick={onAddClassNode}>
                    Nueva clase
                </button>
                <button className="px-3 py-1 rounded-lg bg-red-100 text-red-700 text-sm" onClick={onDeleteSelection}>
                    Eliminar selección
                </button>
            </div>

            {/* Tipo de relación para NUEVAS conexiones */}
            <div className="border rounded-lg p-2">
                <div className="text-xs text-gray-600 mb-1">Tipo de relación para nuevas conexiones</div>
                <select
                    className="w-full border rounded p-1 text-sm"
                    value={currentRelationKind}
                    onChange={(e) => onChangeRelationKind(e.target.value as RelationKind)}
                    onKeyDown={(e) => e.stopPropagation()}
                >
                    <option value="association">Association</option>
                    <option value="aggregation">Aggregation (rombo)</option>
                    <option value="composition">Composition (rombo sólido)</option>
                    <option value="inheritance">Inheritance (flecha cerrada)</option>
                    <option value="dependency">Dependency (línea discontinua)</option>
                </select>
                <p className="text-[11px] text-gray-500 mt-1">Conecta arrastrando desde un handle ●</p>
            </div>

            {/* Editor de Nodo */}
            {selectedNodeData && (
                <div className="border rounded-lg p-2">
                    <div className="flex items-center justify-between mb-2">
                        <div className="font-medium text-sm">Editar clase</div>
                        <span className="text-[11px] text-gray-500">{selectedNodeData.label || "Clase"}</span>
                    </div>

                    <label className="text-xs text-gray-600">Nombre</label>
                    <input
                        className="w-full border rounded p-1 text-sm mb-2"
                        value={selectedNodeData.label}
                        onChange={(e) => onUpdateSelectedNode((d) => ({ ...d, label: e.target.value }))}
                        onKeyDown={(e) => e.stopPropagation()}
                    />

                    <div className="flex items-center justify-between mt-2 mb-1">
                        <label className="text-xs text-gray-600">Atributos</label>
                        <button
                            className="px-2 py-1 rounded-md bg-blue-600 text-white text-xs hover:bg-blue-700"
                            onClick={() => {
                                setAttrEditIndex(null);
                                setAttrModalOpen(true);
                            }}
                        >
                            + Añadir
                        </button>
                    </div>

                    {selectedNodeData.attributes?.length ? (
                        <ul className="space-y-1 max-h-40 overflow-auto pr-1">
                            {selectedNodeData.attributes.map((a, i) => (
                                <li
                                    key={i}
                                    className="group flex items-center justify-between gap-2 rounded-md border px-2 py-1 text-xs"
                                >
                                    <span className="truncate">+ {a}</span>
                                    <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100">
                                        <button
                                            className="px-2 py-0.5 rounded border text-[11px] hover:bg-gray-50"
                                            title="Subir"
                                            onClick={() => moveAttribute(i, -1)}
                                        >
                                            ↑
                                        </button>
                                        <button
                                            className="px-2 py-0.5 rounded border text-[11px] hover:bg-gray-50"
                                            title="Bajar"
                                            onClick={() => moveAttribute(i, +1)}
                                        >
                                            ↓
                                        </button>
                                        <button
                                            className="px-2 py-0.5 rounded border text-[11px] hover:bg-gray-50"
                                            title="Editar"
                                            onClick={() => {
                                                setAttrEditIndex(i);
                                                setAttrModalOpen(true);
                                            }}
                                        >
                                            Editar
                                        </button>
                                        <button
                                            className="px-2 py-0.5 rounded border text-[11px] hover:bg-red-50 text-red-600"
                                            title="Eliminar"
                                            onClick={() => removeAttribute(i)}
                                        >
                                            Eliminar
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="text-[11px] text-gray-500 italic">Sin atributos</div>
                    )}

                    <label className="text-xs text-gray-600 mt-3 block">Métodos (uno por línea, sin paréntesis)</label>
                    <textarea
                        className="w-full border rounded p-1 text-sm h-24"
                        value={selectedNodeData.methods.join("\n")}
                        onChange={(e) =>
                            onUpdateSelectedNode((d) => ({
                                ...d,
                                methods: e.target.value.split(/\n+/).filter(Boolean),
                            }))
                        }
                        onKeyDown={(e) => e.stopPropagation()}
                    />
                </div>
            )}

            {/* Editor de Edge */}
            {selectedEdge && (
                <div className="border rounded-lg p-2">
                    <div className="font-medium text-sm mb-2">Editar relación</div>

                    <label className="text-xs text-gray-600">Tipo</label>
                    <select
                        className="w-full border rounded p-1 text-sm mb-2"
                        value={selectedEdge.kind}
                        onChange={(e) => onUpdateSelectedEdge(e.target.value as RelationKind, selectedEdge.label)}
                        onKeyDown={(e) => e.stopPropagation()}
                    >
                        <option value="association">Association</option>
                        <option value="aggregation">Aggregation</option>
                        <option value="composition">Composition</option>
                        <option value="inheritance">Inheritance</option>
                        <option value="dependency">Dependency</option>
                    </select>

                    <label className="text-xs text-gray-600">Etiqueta</label>
                    <input
                        className="w-full border rounded p-1 text-sm mb-2"
                        value={selectedEdge.label ?? ""}
                        onChange={(e) => onUpdateSelectedEdge(selectedEdge.kind, e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()}
                    />

                    {/* NUEVO: Multiplicidades */}
                    <div className="mt-2">
                        <div className="text-xs text-gray-600 mb-1">Multiplicidades</div>

                        {/* Sugerencias rápidas */}
                        <datalist id="uml-mult-list">
                            <option value="1" />
                            <option value="0..1" />
                            <option value="*" />
                            <option value="1..*" />
                            <option value="0..*" />
                        </datalist>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-[11px] text-gray-600 mb-1">
                                    En <b>source</b>
                                </label>
                                <input
                                    list="uml-mult-list"
                                    className="w-full border rounded p-1 text-sm"
                                    value={selectedEdge.multSrc ?? ""}
                                    onChange={(e) => onUpdateSelectedEdgeMultiplicity?.("src", e.target.value)}
                                    onKeyDown={(e) => e.stopPropagation()}
                                    placeholder="ej. 1, 0..1, *, 1..*"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] text-gray-600 mb-1">
                                    En <b>target</b>
                                </label>
                                <input
                                    list="uml-mult-list"
                                    className="w-full border rounded p-1 text-sm"
                                    value={selectedEdge.multDst ?? ""}
                                    onChange={(e) => onUpdateSelectedEdgeMultiplicity?.("dst", e.target.value)}
                                    onKeyDown={(e) => e.stopPropagation()}
                                    placeholder="ej. 1, 0..1, *, 1..*"
                                />
                            </div>
                        </div>

                        <p className="text-[11px] text-gray-500 mt-1">
                            Tip: en agregación/composición suele ser <b>1</b> en el “todo” (rombo) y <b>0..*</b> o <b>1..*</b> en la
                            “parte”.
                        </p>
                    </div>

                    {/* Orientación */}
                    <div className="mt-3">
                        <div className="text-xs text-gray-600 mb-1">Orientación (rombo/flecha)</div>
                        <div className="flex items-center gap-3 text-sm">
                            <label className="inline-flex items-center gap-1">
                                <input
                                    type="radio"
                                    name="edge-dir"
                                    checked={(selectedEdge.dir ?? "src") === "src"}
                                    onChange={() => onSetSelectedEdgeDir?.("src")}
                                />
                                <span>
                  en <b>source</b>
                </span>
                            </label>
                            <label className="inline-flex items-center gap-1">
                                <input
                                    type="radio"
                                    name="edge-dir"
                                    checked={(selectedEdge.dir ?? "src") === "dst"}
                                    onChange={() => onSetSelectedEdgeDir?.("dst")}
                                />
                                <span>
                  en <b>target</b>
                </span>
                            </label>

                            <button
                                className="ml-auto px-2 py-1 rounded border text-xs hover:bg-gray-50"
                                onClick={() => onFlipSelectedEdge?.()}
                                disabled={!onFlipSelectedEdge}
                                title="Invertir extremos (source ↔ target)"
                            >
                                Invertir extremos
                            </button>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-1">
                            * Si la opción aparece deshabilitada, implementa estos handlers en el contenedor.
                        </p>
                    </div>
                </div>
            )}

            {!selectedNodeData && !selectedEdge && (
                <div className="text-xs text-gray-500">
                    Selecciona una <b>clase</b> o una <b>relación</b> para editar.
                </div>
            )}

            {/* Modal añadir/editar atributo */}
            <AttributeModal
                open={attrModalOpen}
                initial={attrInitial}
                onClose={() => setAttrModalOpen(false)}
                onConfirm={(a) => {
                    if (attrEditIndex == null) addAttribute(a);
                    else updateAttributeAt(attrEditIndex, a);
                }}
            />
        </div>
    );
}
