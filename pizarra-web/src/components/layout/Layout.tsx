// Layout.tsx
import { useState } from "react";
import Header from "./Header";
import Aside from "./Aside";
import Footer from "./Footer";
import { Outlet } from "react-router-dom";

export default function Layout() {
    // Arranca visible (útil en desktop). El mismo estado controla móvil y desktop.
    const [mostrarAside, setMostrarAside] = useState(true);

    return (
        <div className="h-screen w-screen overflow-hidden flex flex-col">
            <Header onToggleAside={() => setMostrarAside(v => !v)} />

            <div className="flex flex-1 overflow-hidden">
                {/* Desktop: aside fijo controlado por estado */}
                {mostrarAside && (
                    <aside className="hidden md:block">
                        <Aside />
                    </aside>
                )}

                {/* Móvil: drawer controlado por el mismo estado */}
                <div
                    className={`md:hidden fixed inset-0 z-50 transition-opacity ${
                        mostrarAside ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                    }`}
                >
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/40"
                        onClick={() => setMostrarAside(false)}
                    />
                    {/* Panel */}
                    <div
                        className={`absolute inset-y-0 left-0 transform transition-transform duration-300 ${
                            mostrarAside ? "translate-x-0" : "-translate-x-full"
                        }`}
                    >
                        <Aside />
                    </div>
                </div>

                {/* Contenido principal */}
                <main className="flex-1 overflow-y-auto overflow-x-hidden bg-gray-50 p-4">
                    <Outlet />
                </main>
            </div>

            <Footer />
        </div>
    );
}
