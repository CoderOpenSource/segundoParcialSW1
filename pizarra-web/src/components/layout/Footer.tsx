// src/components/Footer.tsx
import {
    Github,
    Twitter,
    Globe,
    Mail,
    Shield,
    FileText,
    HelpCircle,
    Heart,
} from "lucide-react";

export default function Footer() {
    const year = new Date().getFullYear();

    return (
        <footer className="w-full border-t border-gray-200 bg-white">
            <div className="mx-auto max-w-screen-2xl px-4 sm:px-6">
                {/* Fila principal */}
                <div className="flex flex-col md:flex-row items-center md:items-center justify-between gap-3 py-3">
                    {/* Izquierda: copy + “hecho con ❤️” */}
                    <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
                        <span>© {year} Pizarra Pro.</span>
                        <span className="hidden sm:inline">Todos los derechos reservados.</span>
                        <span className="inline-flex items-center gap-1 text-gray-500">
              <Heart className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">Hecho con cariño</span>
            </span>
                    </div>

                    {/* Centro: enlaces rápidos (se apilan en móvil) */}
                    <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm text-gray-600">
                        <a
                            href="/ayuda"
                            className="inline-flex items-center gap-1 hover:text-blue-700"
                        >
                            <HelpCircle className="h-4 w-4" />
                            Ayuda
                        </a>
                        <a
                            href="/privacidad"
                            className="inline-flex items-center gap-1 hover:text-blue-700"
                        >
                            <Shield className="h-4 w-4" />
                            Privacidad
                        </a>
                        <a
                            href="/terminos"
                            className="inline-flex items-center gap-1 hover:text-blue-700"
                        >
                            <FileText className="h-4 w-4" />
                            Términos
                        </a>
                        <a
                            href="/contacto"
                            className="inline-flex items-center gap-1 hover:text-blue-700"
                        >
                            <Mail className="h-4 w-4" />
                            Contacto
                        </a>
                    </nav>

                    {/* Derecha: redes / acciones */}
                    <div className="flex items-center gap-2">
                        <a
                            href="https://pizarrapro.app"
                            aria-label="Sitio"
                            className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                        >
                            <Globe className="h-4.5 w-4.5" />
                        </a>
                        <a
                            href="https://github.com/tu-org/tu-repo"
                            aria-label="GitHub"
                            className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                        >
                            <Github className="h-4.5 w-4.5" />
                        </a>
                        <a
                            href="https://twitter.com/tu_cuenta"
                            aria-label="Twitter"
                            className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                        >
                            <Twitter className="h-4.5 w-4.5" />
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
