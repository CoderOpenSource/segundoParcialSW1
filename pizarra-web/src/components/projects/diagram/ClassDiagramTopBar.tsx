// src/views/components/ClassDiagramTopBar.tsx
import React, { useState } from "react";
import { Menu, X, Download, Save } from "lucide-react";

type Props = {
    isSaving?: boolean;
    lastSavedAt?: Date | null;
    isDirty?: boolean;
    onSave: () => void;
    onExportXMI: () => void;   // 👈 nuevo
};

export default function ClassDiagramTopBar({
                                               isSaving,
                                               lastSavedAt,
                                               isDirty,
                                               onSave,
                                               onExportXMI,
                                           }: Props) {
    const [open, setOpen] = useState(false);

    const savedLabel = lastSavedAt
        ? `Guardado ${new Intl.DateTimeFormat(undefined, {
            hour: "2-digit",
            minute: "2-digit",
        }).format(lastSavedAt)}`
        : "Sin guardar";

    return (
        <header className="w-full border-b bg-white/70 backdrop-blur sticky top-0 z-20">
            <div className="mx-auto max-w-screen-2xl px-3 py-2 flex items-center justify-between">
                {/* Brand */}
                <div className="flex items-center gap-2">
                    <button
                        className="md:hidden p-2 rounded-lg hover:bg-gray-100"
                        onClick={() => setOpen(!open)}
                        aria-label="Toggle menu"
                    >
                        {open ? <X size={18} /> : <Menu size={18} />}
                    </button>
                    <span className="font-semibold text-sm md:text-base">UML Studio</span>
                    {isDirty && (
                        <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              cambios sin guardar
            </span>
                    )}
                </div>

                {/* Desktop actions */}
                <nav className="hidden md:flex items-center gap-2">
                    <button
                        onClick={onSave}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-sm hover:bg-blue-700 disabled:opacity-60"
                        disabled={isSaving}
                    >
                        <Save size={16} />
                        {isSaving ? "Guardando..." : "Guardar"}
                    </button>

                    <button
                        onClick={onExportXMI}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 text-sm hover:bg-gray-200"
                        title="Exportar a Enterprise Architect (XMI 2.1)"
                    >
                        <Download size={16} />
                        Exportar XMI (EA)
                    </button>

                    <div className="ml-2 text-[12px] text-gray-500">{savedLabel}</div>
                </nav>
            </div>

            {/* Mobile dropdown */}
            {open && (
                <div className="md:hidden border-t px-3 pb-3 space-y-2">
                    <button
                        onClick={onSave}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-blue-600 text-white text-sm hover:bg-blue-700 disabled:opacity-60"
                        disabled={isSaving}
                    >
                        <Save size={16} />
                        {isSaving ? "Guardando..." : "Guardar"}
                    </button>

                    <button
                        onClick={onExportXMI}
                        className="w-full px-3 py-2 rounded-lg bg-gray-100 text-sm hover:bg-gray-200 inline-flex items-center justify-center gap-2"
                    >
                        <Download size={16} />
                        Exportar XMI (EA)
                    </button>

                    <div className="text-[12px] text-gray-500">{savedLabel}</div>
                </div>
            )}
        </header>
    );
}
