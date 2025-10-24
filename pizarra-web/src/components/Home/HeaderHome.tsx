import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ModalComenzar from "../ModalComenzar";
import { useUI } from "../../context/UIContext";

const APP_NAME = "ClassDiagram EA";
const TAGLINE = "Diagramador de clases que exporta en formato aceptable por Enterprise Architect";

function IconBrain(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
            <path strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                  d="M8 6a3 3 0 1 1 6 0m-6 0a3 3 0 1 0-3 3m3-3a3 3 0 0 0 3 3m3-3a3 3 0 1 1 3 3m-3-3a3 3 0 0 1-3 3M5 9a3 3 0 0 0 0 6h2m10-6a3 3 0 0 1 0 6h-2M7 15v2a3 3 0 0 0 3 3h1m6-5v2a3 3 0 0 1-3 3h-1" />
        </svg>
    );
}
function IconLock(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
            <rect x="4" y="11" width="16" height="9" rx="2" strokeWidth="1.8" />
            <path d="M8 11V7a4 4 0 1 1 8 0v4" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
    );
}
function IconRocket(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
            <path strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                  d="M14 4.5c2.5.2 4.5 2.2 4.7 4.7L13 15l-5.8-5.7C9.8 6.5 11.6 4.7 14 4.5Z" />
            <path strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                  d="M7 14l-2.5.5L4 17l2.5-1L8 14m4.5-8.5L14 4.5m-3.5 3l2 2" />
            <circle cx="15.5" cy="8.5" r="1.2" strokeWidth="1.8" />
        </svg>
    );
}
function IconMenu(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
            <path d="M4 6h16M4 12h16M4 18h16" strokeWidth="2" />
        </svg>
    );
}
function IconMinus(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
            <path d="M5 12h14" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

export default function HeaderHome() {
    const { mostrarModal, setMostrarModal } = useUI();
    const [open, setOpen] = useState(false);

    // Bloqueo de scroll cuando el menú móvil está abierto
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = open ? "hidden" : prev || "";
        return () => { document.body.style.overflow = prev || ""; };
    }, [open]);

    // Cerrar con ESC
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    // Header opaco cuando hay overlay
    const headerClass = open
        ? "bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800"
        : "bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 dark:bg-neutral-900/70 border-b border-neutral-200 dark:border-neutral-800";

    return (
        <>
            {/* Header FIJO */}
            <header className={`fixed top-0 left-0 right-0 z-50 ${headerClass}`}>
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="flex h-16 items-center justify-between">
                        {/* Marca + tagline */}
                        <Link to="/" className="group flex items-center gap-3" aria-label="Ir al inicio">
              <span className="grid h-10 w-10 place-content-center rounded-xl bg-black text-white dark:bg-white dark:text-neutral-900 shadow-sm transition group-hover:opacity-90">
                <IconBrain className="h-6 w-6" />
              </span>
                            <div className="flex flex-col">
                <span className="text-lg font-semibold tracking-tight text-neutral-900 transition-colors group-hover:text-neutral-700 dark:text-neutral-100 dark:group-hover:text-neutral-300">
                  {APP_NAME}
                </span>
                                <span className="hidden sm:block text-[11px] leading-tight text-neutral-500 dark:text-neutral-400">
                  {TAGLINE}
                </span>
                            </div>
                        </Link>

                        {/* Nav Desktop */}
                        <nav className="hidden md:flex items-center gap-3">
                            <Link
                                to="/login"
                                className="
                  inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium
                  border-neutral-300 text-neutral-800 bg-neutral-100 hover:bg-neutral-900 hover:text-white
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20
                  dark:border-neutral-700 dark:text-neutral-100 dark:bg-neutral-800
                  dark:hover:bg-white dark:hover:text-neutral-900 dark:focus-visible:ring-white/20
                  transition
                "
                            >
                                <IconLock className="h-4 w-4" />
                                Iniciar sesión
                            </Link>

                            <button
                                onClick={() => setMostrarModal(true)}
                                className="
                  inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold
                  bg-black text-white hover:bg-neutral-800
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20
                  dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 dark:focus-visible:ring-white/20
                  transition
                "
                            >
                                <IconRocket className="h-4 w-4" />
                                Comenzar gratis
                            </button>
                        </nav>

                        {/* Botón móvil */}
                        <button
                            onClick={() => setOpen(v => !v)}
                            aria-label={open ? "Cerrar menú" : "Abrir menú"}
                            aria-expanded={open}
                            aria-controls="mobile-menu"
                            className="
                md:hidden rounded-lg border border-neutral-300 p-2
                hover:bg-neutral-50
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20
                dark:border-neutral-700 dark:hover:bg-neutral-800 dark:focus-visible:ring-white/20
                transition
              "
                        >
                            {open ? <IconMinus className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
                        </button>
                    </div>

                    {/* Menú móvil superpuesto */}
                    {open && (
                        <>
                            {/* Overlay debajo del header */}
                            <button
                                aria-hidden
                                onClick={() => setOpen(false)}
                                className="fixed top-16 inset-x-0 bottom-0 z-40 bg-black/40 md:hidden"
                                tabIndex={-1}
                            />
                            <div
                                id="mobile-menu"
                                className="
                  fixed top-16 inset-x-0 z-50 md:hidden
                  border-b border-neutral-200 bg-white
                  dark:border-neutral-800 dark:bg-neutral-900
                "
                            >
                                <div className="px-4 py-4 flex flex-col gap-2">
                                    <Link
                                        to="/login"
                                        onClick={() => setOpen(false)}
                                        className="
                      inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium
                      border-neutral-300 text-neutral-900 bg-neutral-50 hover:bg-neutral-100
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20
                      dark:border-neutral-700 dark:text-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-700
                      dark:focus-visible:ring-white/20 transition
                    "
                                    >
                                        <IconLock className="h-4 w-4" />
                                        Iniciar sesión
                                    </Link>

                                    <button
                                        onClick={() => { setOpen(false); setMostrarModal(true); }}
                                        className="
                      inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold
                      bg-black text-white hover:bg-neutral-800
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20
                      dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 dark:focus-visible:ring-white/20
                      transition
                    "
                                    >
                                        <IconRocket className="h-4 w-4" />
                                        Comenzar gratis
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </header>

            {/* Spacer para que el contenido no quede debajo del header fijo */}
            <div aria-hidden className="h-16" />

            {/* Modal */}
            {mostrarModal && <ModalComenzar />}
        </>
    );
}
