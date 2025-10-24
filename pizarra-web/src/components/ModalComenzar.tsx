// src/components/ModalComenzar.tsx
import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useUI } from "../context/UIContext";
import {
    requestVerificationCode,
    isEmailValid,
    normalizeEmail,
} from "../services/email";

const APP_NAME = "ClassDiagram EA";
const TAGLINE  = "Diagramador de clases con exportación compatible con Enterprise Architect";

function IconChevronDown(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
            <path d="M6 9l6 6 6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
function IconMail(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props}>
            <rect x="3" y="5" width="18" height="14" rx="2" strokeWidth="1.8" />
            <path d="M4 7l8 6 8-6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}
function IconSpinner(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" className={props.className}>
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.25" />
            <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" fill="none">
                <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.9s" repeatCount="indefinite"/>
            </path>
        </svg>
    );
}

export default function ModalComenzar() {
    const { setMostrarModal, setEmail, email } = useUI();
    const [localEmail, setLocalEmail] = useState(email || "");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hoverBtn, setHoverBtn] = useState(false);
    const navigate = useNavigate();
    const dialogRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Autofocus
    useEffect(() => {
        const t = setTimeout(() => inputRef.current?.focus(), 50);
        return () => clearTimeout(t);
    }, []);

    const handleSubmit = useCallback(async () => {
        if (loading) return;

        const cleaned = normalizeEmail(localEmail);
        if (cleaned === "") {
            setError("❌ El campo de correo no puede estar vacío.");
            return;
        }
        if (!isEmailValid(cleaned)) {
            setError("⚠️ El correo electrónico no es válido.");
            return;
        }

        setError(null);
        setLoading(true);
        try {
            const res = await requestVerificationCode(cleaned, {
                // Puedes ajustar timeout o headers aquí si lo necesitás
                timeoutMs: 12000,
            });

            if (!res.ok) {
                // Mensajes consistentes con los que ya usabas
                if (res.status === 409) {
                    setError("⚠️ Este correo ya está registrado. Intenta iniciar sesión.");
                } else {
                    setError(res.message || "❌ Error al enviar el código.");
                }
                return;
            }

            setEmail(cleaned);
            setMostrarModal(false);
            navigate("/verification", { state: { fromModal: true } });
        } catch (err) {
            // Por si en el futuro cambiás a ensureVerificationCode con throw
            console.error("❌ Error:", err);
            setError("❌ No se pudo enviar el código. Intenta de nuevo.");
        } finally {
            setLoading(false);
        }
    }, [localEmail, loading, navigate, setEmail, setMostrarModal]);

    // ESC / Enter
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setMostrarModal(false);
            if (e.key === "Enter") handleSubmit();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [handleSubmit, setMostrarModal]);

    return (
        <div
            id="modal-overlay"
            className="
        fixed inset-0 z-[60]
        flex items-center justify-center
        bg-black/50 backdrop-blur-sm
        p-4 sm:p-6
        overflow-y-auto overscroll-contain
      "
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onMouseDown={(e) => {
                // cierra sólo si se clickea el overlay, no los hijos
                if (e.target === e.currentTarget) setMostrarModal(false);
            }}
        >
            <div
                ref={dialogRef}
                className="
          relative w-full max-w-md
          rounded-2xl shadow-2xl
          bg-white/95 dark:bg-neutral-900/95
          border border-neutral-200/70 dark:border-neutral-800
          ring-1 ring-black/5 dark:ring-white/5
          overflow-hidden
          max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-4rem)]
        "
            >
                {/* Top bar */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200/70 dark:border-neutral-800">
                    <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-content-center rounded-lg bg-black text-white dark:bg-white dark:text-neutral-900">
              <IconMail className="h-4 w-4" />
            </span>
                        <div className="leading-tight">
                            <h2 id="modal-title" className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                                Comenzá gratis en <span className="tracking-tight">{APP_NAME}</span>
                            </h2>
                            <p className="hidden sm:block text-xs text-neutral-500 dark:text-neutral-400">
                                {TAGLINE}
                            </p>
                        </div>
                    </div>

                    {/* Cerrar (chevron) */}
                    <button
                        onClick={() => setMostrarModal(false)}
                        className="
              inline-flex h-9 w-9 items-center justify-center rounded-lg
              border border-transparent hover:border-neutral-300 dark:hover:border-neutral-700
              bg-neutral-100/70 hover:bg-neutral-200 dark:bg-neutral-800/70 dark:hover:bg-neutral-700
              text-neutral-700 dark:text-neutral-200
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20
              transition
            "
                        aria-label="Cerrar modal"
                    >
                        <IconChevronDown className="h-5 w-5" />
                    </button>
                </div>

                {/* Contenido desplazable en pantallas chicas */}
                <div className="px-5 py-5 sm:px-6 sm:py-6 overflow-y-auto">
                    <p className="text-sm text-neutral-600 dark:text-neutral-300 mb-3">
                        Te enviaremos un código de verificación al correo para empezar a diagramar clases y exportar a Enterprise Architect.
                    </p>

                    <div className="space-y-2">
                        <label htmlFor="email" className="sr-only">Correo electrónico</label>
                        <div
                            className={`
                relative rounded-xl border bg-neutral-50 dark:bg-neutral-800
                ${error ? "border-red-600" : "border-neutral-200 dark:border-neutral-700"}
                focus-within:ring-2 focus-within:ring-black/20 dark:focus-within:ring-white/20
              `}
                        >
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-neutral-500 dark:text-neutral-400">
                                <IconMail className="h-4 w-4" />
                            </div>
                            <input
                                ref={inputRef}
                                id="email"
                                type="email"
                                inputMode="email"
                                autoComplete="email"
                                placeholder="tu@correo.com"
                                value={localEmail}
                                onChange={(e) => setLocalEmail(e.target.value)}
                                className="
                  block w-full rounded-xl border-0 bg-transparent
                  pl-10 pr-4 py-3 text-sm
                  text-neutral-900 dark:text-neutral-100
                  placeholder:text-neutral-400 dark:placeholder:text-neutral-500
                  focus:outline-none
                "
                            />
                        </div>

                        {error && (
                            <div className="text-sm text-white bg-red-600/95 rounded-lg px-3 py-2 font-medium">
                                {error}
                            </div>
                        )}
                    </div>

                    <div className="mt-4">
                        <button
                            onClick={handleSubmit}
                            disabled={loading}
                            onMouseEnter={() => setHoverBtn(true)}
                            onMouseLeave={() => setHoverBtn(false)}
                            className={`
                w-full inline-flex items-center justify-center gap-2
                rounded-xl px-4 py-3 text-sm font-semibold
                transition
                ${loading
                                ? "bg-neutral-700 text-white cursor-not-allowed"
                                : "bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"}
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20
              `}
                        >
                            {loading ? (
                                <IconSpinner className="h-5 w-5" />
                            ) : (
                                <>
                  <span className={`transition-all ${hoverBtn ? "opacity-100 -translate-x-1" : "opacity-0 -translate-x-3"}`}>
                    🚀
                  </span>
                                    Continuar con correo electrónico
                                </>
                            )}
                        </button>

                        <p className="mt-3 text-[12px] text-neutral-500 dark:text-neutral-400 text-center">
                            No compartimos tu email. Podés cancelar cuando quieras.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
