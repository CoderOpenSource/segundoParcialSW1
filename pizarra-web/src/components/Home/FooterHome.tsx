const APP_NAME = "ClassDiagram EA";
const MICRO_COPY = "Exporta tus diagramas en formato compatible con Enterprise Architect";

export default function FooterHome() {
    const year = new Date().getFullYear();

    return (
        <footer
            className="
        mt-16
        border-t border-neutral-200 dark:border-neutral-800
        bg-gray-50 dark:bg-neutral-950
        text-sm text-gray-600 dark:text-neutral-400
        pb-[env(safe-area-inset-bottom)]
      "
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* fila principal */}
                <div className="flex flex-col gap-4 py-8 md:flex-row md:items-center md:justify-between">
                    <p className="text-center md:text-left">
                        © {year}{" "}
                        <span className="font-semibold text-gray-800 dark:text-neutral-100">
              {APP_NAME}
            </span>{" "}
                        — Todos los derechos reservados.
                    </p>

                    {/* navegación secundaria */}
                    <nav aria-label="Enlaces legales">
                        <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                            <li>
                                <a
                                    href="#"
                                    className="rounded hover:underline hover:text-gray-900 dark:hover:text-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20"
                                >
                                    Privacidad
                                </a>
                            </li>
                            <li>
                                <a
                                    href="#"
                                    className="rounded hover:underline hover:text-gray-900 dark:hover:text-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20"
                                >
                                    Términos
                                </a>
                            </li>
                            <li>
                                <a
                                    href="#contacto"
                                    className="rounded hover:underline hover:text-gray-900 dark:hover:text-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20"
                                >
                                    Contacto
                                </a>
                            </li>
                        </ul>
                    </nav>
                </div>

                {/* línea fina + micro copy + redes */}
                <div className="border-t border-neutral-200 dark:border-neutral-800" />
                <div className="py-4 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <span className="text-xs text-gray-500 dark:text-neutral-500 text-center">
            {MICRO_COPY}
          </span>

                    <div className="flex gap-3">
                        <a
                            href="#"
                            aria-label="X (Twitter)"
                            className="rounded p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20 transition"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" stroke="currentColor" fill="none">
                                <path d="M22 5.8c-.7.3-1.4.5-2.1.6.8-.5 1.4-1.2 1.7-2.1-.7.4-1.6.8-2.4.9A3.6 3.6 0 0 0 12 7.9c0 .3 0 .6.1.9A10.3 10.3 0 0 1 3 5.2a3.6 3.6 0 0 0 1.1 4.8c-.6 0-1.2-.2-1.7-.4 0 1.7 1.2 3.2 2.9 3.6-.5.1-1 .2-1.5.1.4 1.4 1.8 2.4 3.3 2.4A7.3 7.3 0 0 1 2 18.6a10.3 10.3 0 0 0 15.8-8.7v-.5c.7-.4 1.4-1 1.9-1.6Z" strokeWidth="1.5" strokeLinejoin="round"/>
                            </svg>
                        </a>
                        <a
                            href="#"
                            aria-label="GitHub"
                            className="rounded p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20 transition"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" stroke="currentColor" fill="none">
                                <path d="M9 19c-4 1.5-4-2-6-2m12 4v-3.9c0-1 .1-1.3-.7-2 2.4-.3 4.9-1.2 4.9-5A3.9 3.9 0 0 0 17 6.1 3.6 3.6 0 0 0 16.9 3S16 2.7 14 4a13.4 13.4 0 0 0-10 0C2 2.7 1.1 3 1.1 3A3.6 3.6 0 0 0 1 6.1 3.9 3.9 0 0 0 .9 10c0 3.8 2.5 4.7 4.9 5-.7.6-.7 1-.7 2V21" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
