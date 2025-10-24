// src/views/auth/Verification.tsx
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useNavigate, useNavigationType, NavigationType } from "react-router-dom";
import { useUI } from "../../context/UIContext";
import spamGif from "../../assets/spam.gif";
import {
    requestVerificationCode,
    verifyCode,
    normalizeEmail,
    isOtpCodeValid,
} from "../../services/email";

export default function Verification() {
    const navigate = useNavigate();
    const navigationType = useNavigationType();
    const { email, setMostrarModal } = useUI();

    const [verificando, setVerificando] = useState(false);
    const [mensaje, setMensaje] = useState("");
    const [valores, setValores] = useState(["", "", "", ""]);
    const [reenviando, setReenviando] = useState(false);
    const [cooldown, setCooldown] = useState(0); // seg para reenviar
    const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

    // Redirige si no hay email, reabre modal si vino con "Atrás"
    useEffect(() => {
        if (!email?.trim()) {
            navigate("/", { replace: true });
            return;
        }
        if (navigationType === NavigationType.Pop) {
            setMostrarModal(true);
        }
    }, [email, navigate, setMostrarModal, navigationType]);

    // Autofocus primer input
    useEffect(() => {
        const t = setTimeout(() => inputsRef.current[0]?.focus(), 80);
        return () => clearTimeout(t);
    }, []);

    // Cooldown del botón “Reenviar”
    useEffect(() => {
        if (!cooldown) return;
        const t = setInterval(() => setCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
        return () => clearInterval(t);
    }, [cooldown]);

    const maskedEmail = useMemo(() => {
        const e = normalizeEmail(email || "");
        const [user, dom] = e.split("@");
        if (!user || !dom) return e;
        const visible = user.slice(0, 2);
        return `${visible}${"•".repeat(Math.max(1, user.length - 2))}@${dom}`;
    }, [email]);

    const getMensajeColor = useCallback((m: string) => {
        if (m.startsWith("✅")) return "bg-green-100 text-green-800 ring-1 ring-green-300";
        if (m.startsWith("❌")) return "bg-red-100 text-red-800 ring-1 ring-red-300";
        if (m.startsWith("⚠️")) return "bg-yellow-100 text-yellow-800 ring-1 ring-yellow-300";
        if (m.startsWith("📨") || m.startsWith("🔎")) return "bg-blue-100 text-blue-800 ring-1 ring-blue-300";
        return "bg-gray-100 text-gray-700 ring-1 ring-gray-300";
    }, []);

    const handleChange = (index: number, value: string) => {
        if (!/^\d?$/.test(value)) return;
        const nuevos = [...valores];
        nuevos[index] = value;
        setValores(nuevos);
        if (value && index < inputsRef.current.length - 1) {
            inputsRef.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Backspace") {
            e.preventDefault();
            if (valores[index]) {
                const nuevos = [...valores];
                nuevos[index] = "";
                setValores(nuevos);
            } else if (index > 0) {
                inputsRef.current[index - 1]?.focus();
                const nuevos = [...valores];
                nuevos[index - 1] = "";
                setValores(nuevos);
            }
        }
        if (e.key === "ArrowLeft" && index > 0) inputsRef.current[index - 1]?.focus();
        if (e.key === "ArrowRight" && index < 3) inputsRef.current[index + 1]?.focus();
        if (e.key === "Enter") {
            // si ya hay 4 dígitos, permite enviar con Enter
            const code = valores.join("");
            if (isOtpCodeValid(code)) handleContinuar();
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        const pasted = e.clipboardData.getData("Text").replace(/\D/g, "").slice(0, 4);
        if (!/^\d{1,4}$/.test(pasted)) return;
        const final = ["", "", "", ""];
        pasted.split("").forEach((char, i) => (final[i] = char));
        setValores(final);
        inputsRef.current[Math.min(3, pasted.length - 1)]?.focus();
    };

    const clearInputs = useCallback(() => {
        setValores(["", "", "", ""]);
        // re-enfoca el primero
        setTimeout(() => inputsRef.current[0]?.focus(), 0);
    }, []);

    const handleContinuar = useCallback(async () => {
        const codigo = valores.join("");
        if (!isOtpCodeValid(codigo)) {
            setMensaje("⚠️ El código debe tener 4 dígitos.");
            return;
        }
        setVerificando(true);
        setMensaje("🔎 Verificando...");

        try {
            const res = await verifyCode(email || "", codigo);
            if (!res.ok) {
                throw new Error(res.message || "Error al verificar.");
            }
            setMensaje("✅ Código verificado correctamente.");
            setTimeout(() => navigate("/register"), 800);
        } catch (err: any) {
            setMensaje("❌ " + (err?.message || "No se pudo verificar."));
        } finally {
            setVerificando(false);
        }
    }, [valores, email, navigate]);

    const handleReenviar = useCallback(async () => {
        if (cooldown || reenviando) return;
        setReenviando(true);
        setMensaje("📨 Reenviando código...");

        // ✅ limpiar inputs y estado al reenviar
        clearInputs();

        try {
            const res = await requestVerificationCode(email || "", { timeoutMs: 12000 });
            if (!res.ok) {
                throw new Error(
                    res.status === 409
                        ? "Este correo ya está registrado. Intenta iniciar sesión."
                        : res.message || "Error al reenviar código."
                );
            }
            setMensaje("✅ Código reenviado al correo.");
            setCooldown(60); // 60s de espera
        } catch (err: any) {
            setMensaje("❌ " + (err?.message || "No se pudo reenviar el código."));
        } finally {
            setReenviando(false);
        }
    }, [cooldown, reenviando, email, clearInputs]);

    return (
        <div className="min-h-screen relative overflow-hidden bg-gradient-to-b from-white to-neutral-100 dark:from-neutral-950 dark:to-neutral-900">
            {/* Decor top glow */}
            <div className="pointer-events-none absolute inset-x-0 top-[-120px] h-[240px] bg-[radial-gradient(80%_60%_at_50%_100%,rgba(0,0,0,0.15),transparent)] dark:bg-[radial-gradient(80%_60%_at_50%_100%,rgba(255,255,255,0.08),transparent)]" />

            <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
                    {/* Columna izquierda: Card de verificación */}
                    <div className="order-2 lg:order-1">
                        <div className="rounded-2xl border border-neutral-200/70 dark:border-neutral-800/80 bg-white/80 dark:bg-neutral-900/70 backdrop-blur-md shadow-xl">
                            <div className="px-5 sm:px-7 py-6 sm:py-8">
                                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                                    📨 Verifica tu correo
                                </h1>

                                <p className="mt-2 text-neutral-700 dark:text-neutral-300">
                                    Te hemos enviado un código a:
                                </p>
                                <div className="mt-1 inline-flex items-center gap-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-neutral-900 dark:text-neutral-100 font-semibold">
                                    <span className="truncate">{maskedEmail}</span>
                                    <button
                                        className="ml-1 text-sm font-semibold underline decoration-dotted hover:opacity-80"
                                        onClick={() => setMostrarModal(true)}
                                    >
                                        Editar correo
                                    </button>
                                </div>

                                {/* OTP */}
                                <div
                                    className="mt-6 flex justify-between sm:justify-start sm:gap-3"
                                    onPaste={handlePaste}
                                    role="group"
                                    aria-label="Ingresá el código de 4 dígitos"
                                >
                                    {valores.map((valor, i) => (
                                        <input
                                            key={i}
                                            ref={(el) => (inputsRef.current[i] = el)}
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            pattern="\d*"
                                            maxLength={1}
                                            value={valor}
                                            onChange={(e) => handleChange(i, e.target.value)}
                                            onKeyDown={(e) => handleKeyDown(i, e)}
                                            disabled={verificando}
                                            className="w-14 h-14 sm:w-16 sm:h-16 text-center text-2xl sm:text-3xl font-semibold tracking-widest
                                 bg-white/90 dark:bg-neutral-800/90 border border-neutral-300 dark:border-neutral-700
                                 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/20 disabled:opacity-60"
                                            aria-label={`Dígito ${i + 1}`}
                                        />
                                    ))}
                                </div>

                                {/* Mensaje */}
                                {mensaje && (
                                    <div
                                        className={`mt-4 text-sm sm:text-base rounded-lg px-4 py-2 font-medium ${getMensajeColor(
                                            mensaje
                                        )}`}
                                        role="status"
                                        aria-live="polite"
                                    >
                                        {mensaje}
                                    </div>
                                )}

                                {/* Botón continuar */}
                                <button
                                    onClick={handleContinuar}
                                    disabled={verificando}
                                    className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3
                             bg-black text-white hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed
                             dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 transition"
                                >
                                    {verificando ? (
                                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                                        </svg>
                                    ) : (
                                        "Continuar"
                                    )}
                                </button>

                                {/* Reenviar */}
                                <div className="mt-6 text-base text-neutral-700 dark:text-neutral-300">
                                    ¿No recibiste el código?{" "}
                                    <button
                                        onClick={handleReenviar}
                                        disabled={reenviando || cooldown > 0}
                                        className="inline-flex items-center gap-2 font-semibold text-neutral-900 dark:text-white hover:underline disabled:opacity-60"
                                    >
                                        {reenviando ? (
                                            <>
                                                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                                                </svg>
                                                Enviando...
                                            </>
                                        ) : cooldown > 0 ? (
                                            `Reenviar en ${cooldown}s`
                                        ) : (
                                            "Reenviar código 🔁"
                                        )}
                                    </button>

                                    {cooldown > 0 && (
                                        <div className="mt-2 h-1 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden" aria-hidden>
                                            <div
                                                className="h-full bg-neutral-900 dark:bg-white transition-all"
                                                style={{ width: `${((60 - cooldown) / 60) * 100}%` }}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Columna derecha: imagen/visual */}
                    <div className="order-1 lg:order-2">
                        <div className="flex items-center justify-center">
                            <div className="relative">
                                <img
                                    src={spamGif}
                                    alt="Verificación"
                                    className="w-full max-w-xs sm:max-w-sm md:max-w-md rounded-2xl shadow-2xl ring-1 ring-black/5 dark:ring-white/10"
                                />
                                {/* Badge flotante */}
                                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 translate-y-1/2
                                rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800
                                px-3 py-1 text-xs sm:text-sm font-semibold shadow">
                                    Revisa la bandeja de spam ✉️
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer chiquito */}
                <p className="mt-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    Si no llega el correo en 1–2 minutos, intenta reenviar o verifica filtros y dominios bloqueados.
                </p>
            </div>
        </div>
    );
}
