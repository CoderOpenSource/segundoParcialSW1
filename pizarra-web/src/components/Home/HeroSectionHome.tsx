import { Link } from "react-router-dom";

const APP_NAME = "ClassDiagram EA";
const TAGLINE  = "Diagramador de clases con exportación compatible con Enterprise Architect";

export default function HeroSectionHome() {
    return (
        <section
            className="
        relative overflow-hidden
        bg-white dark:bg-neutral-950
        px-4 sm:px-6 lg:px-8
      "
        >
            <div className="mx-auto max-w-7xl">
                <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-10 md:gap-12 py-16 md:py-24">
                    {/* Texto */}
                    <div className="w-full md:max-w-xl text-center md:text-left">
                        {/* Badge */}
                        <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-[11px] font-semibold tracking-widest text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                            DIAGRAMADOR DE CLASES
                            <span className="hidden sm:inline-block h-1 w-1 rounded-full bg-neutral-400 dark:bg-neutral-500" />
                            <span className="hidden sm:inline-block">Export EA</span>
                        </div>

                        <h1 className="mt-4 text-4xl sm:text-5xl md:text-6xl font-semibold leading-tight tracking-tight text-neutral-900 dark:text-neutral-50">
                            {APP_NAME}
                        </h1>

                        <p className="mt-3 text-base sm:text-lg text-neutral-600 dark:text-neutral-300">
                            {TAGLINE}. Dibujá clases, atributos, métodos y relaciones; generá archivos en
                            un formato que Enterprise Architect puede importar sin fricción.
                        </p>

                        {/* Bullets cortos */}
                        <ul className="mt-5 grid gap-2 text-sm text-neutral-600 dark:text-neutral-300 sm:grid-cols-2 sm:text-[15px]">
                            <li className="flex items-start gap-2"><span>✅</span><span>UML Class, asociaciones, agregaciones y composiciones</span></li>
                            <li className="flex items-start gap-2"><span>✅</span><span>Estereotipos, visibilidad, tipos y multiplicidades</span></li>
                            <li className="flex items-start gap-2"><span>✅</span><span>Exportación “EA-ready” (XML/XMI compatible)</span></li>
                            <li className="flex items-start gap-2"><span>✅</span><span>Colaboración en tiempo real (opcional)</span></li>
                        </ul>

                        {/* CTAs */}
                        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3">
                            <Link
                                to="/register"
                                className="
                  inline-flex items-center justify-center gap-2
                  rounded-xl bg-black px-6 py-3 text-white
                  hover:bg-neutral-800 transition
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20
                  dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 dark:focus-visible:ring-white/20
                  w-full sm:w-auto
                "
                            >
                                🚀 Comenzar gratis
                            </Link>

                            <a
                                href="#demo"  /* ancla a tu sección/video demo */
                                className="
                  inline-flex items-center justify-center gap-2
                  rounded-xl border border-neutral-300 px-6 py-3 text-neutral-900
                  hover:bg-neutral-50 transition
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20
                  dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:focus-visible:ring-white/20
                  w-full sm:w-auto
                "
                            >
                                ▶️ Ver demo
                            </a>
                        </div>

                        {/* Micro copy */}
                        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
                            Sin tarjeta. Podés exportar ejemplos de inmediato.
                        </p>
                    </div>

                    {/* Media */}
                    <div className="w-full md:w-auto flex justify-center">
                        <img
                            src="/home.gif" /* reemplaza por tu ilustración/video/gif */
                            alt="Editor de clases con exportación a Enterprise Architect"
                            className="w-full max-w-[520px] md:w-[520px] h-auto object-contain select-none rounded-2xl shadow-lg shadow-black/5 dark:shadow-black/30"
                            loading="lazy"
                        />
                    </div>
                </div>
            </div>

            {/* Decor sutil */}
            <div
                aria-hidden
                className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-neutral-200/40 blur-3xl dark:bg-neutral-700/20"
            />
        </section>
    );
}
