// src/pages/auth/Login.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { loginAndStore } from "../../services/auth.service.ts";

const APP_NAME = "ClassDiagram EA";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPwd, setShowPwd] = useState(false);
    const [loading, setLoading] = useState(false);
    const [intentos, setIntentos] = useState(0);
    const [bloqueado, setBloqueado] = useState(false);
    const [tiempoRestante, setTiempoRestante] = useState(0);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    const maxIntentos = 3;
    const bloqueoDuracion = 180; // s

    // ⏱️ countdown cuando está bloqueado
    useEffect(() => {
        let intervalo: NodeJS.Timeout | undefined;
        if (bloqueado && tiempoRestante > 0) {
            intervalo = setInterval(() => {
                setTiempoRestante(prev => {
                    if (prev <= 1) {
                        clearInterval(intervalo);
                        setIntentos(0);
                        setBloqueado(false);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => intervalo && clearInterval(intervalo);
    }, [bloqueado, tiempoRestante]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading || bloqueado) return;

        setLoading(true);
        setError("");

        try {
            await loginAndStore(email, password); // 👈 service hace la llamada y guarda token/usuario
            navigate("/main");
        } catch (err: unknown) {
            const nuevosIntentos = intentos + 1;
            setIntentos(nuevosIntentos);

            const msg = err instanceof Error ? err.message : "Error de login.";
            setError(msg);

            if (nuevosIntentos >= maxIntentos) {
                setBloqueado(true);
                setTiempoRestante(bloqueoDuracion);
            }
        } finally {
            setLoading(false);
        }
    };

    const formatTiempo = (seg: number) => {
        const m = Math.floor(seg / 60);
        const s = seg % 60;
        return `${m}:${s.toString().padStart(2, "0")}`;
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-white to-gray-100 dark:from-neutral-950 dark:to-neutral-900 flex items-center justify-center px-4">
            {/* Card responsiva */}
            <div className="w-full sm:max-w-lg md:max-w-5xl grid grid-cols-1 md:grid-cols-2 rounded-2xl overflow-hidden shadow-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                {/* Columna formulario */}
                <div className="p-6 sm:p-8">
                    <div className="text-center mb-6">
                        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-neutral-50 mb-1">🔐 {APP_NAME}</h1>
                        <p className="text-gray-500 dark:text-neutral-400 text-sm">Ingresá para acceder a tus diagramas</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-5">
                        {/* Email */}
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1">
                                Correo electrónico
                            </label>
                            <input
                                id="email"
                                type="email"
                                inputMode="email"
                                autoComplete="email"
                                placeholder="ej: tu@correo.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading || bloqueado}
                                className="
                  w-full px-4 py-2 rounded-lg
                  border border-gray-300 dark:border-neutral-700
                  bg-white dark:bg-neutral-800
                  text-gray-900 dark:text-neutral-100
                  placeholder:text-gray-400 dark:placeholder:text-neutral-500
                  focus:outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/20
                "
                            />
                        </div>

                        {/* Password con toggle */}
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-neutral-300 mb-1">
                                Contraseña
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPwd ? "text" : "password"}
                                    autoComplete="current-password"
                                    placeholder="********"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    disabled={loading || bloqueado}
                                    className="
                    w-full px-4 py-2 pr-12 rounded-lg
                    border border-gray-300 dark:border-neutral-700
                    bg-white dark:bg-neutral-800
                    text-gray-900 dark:text-neutral-100
                    focus:outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/20
                  "
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPwd(v => !v)}
                                    className="
                    absolute inset-y-0 right-0 px-3 text-sm
                    text-gray-600 hover:text-gray-900
                    dark:text-neutral-400 dark:hover:text-neutral-200
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20
                  "
                                    aria-label={showPwd ? "Ocultar contraseña" : "Mostrar contraseña"}
                                >
                                    {showPwd ? "🙈" : "👁️"}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading || bloqueado}
                            className={`
                w-full py-2 rounded-lg font-semibold transition
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20
                ${loading || bloqueado ? "bg-gray-400 dark:bg-neutral-700 cursor-not-allowed text-white" : "bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"}
              `}
                        >
                            {loading ? "Iniciando..." : "Iniciar sesión"}
                        </button>
                    </form>

                    {/* mensajes */}
                    <div className="mt-3 text-center min-h-[1.25rem]" aria-live="polite">
                        {error && <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>}
                        {!bloqueado && intentos > 0 && !error && (
                            <p className="text-sm text-gray-500 dark:text-neutral-400">
                                Intentos restantes: {maxIntentos - intentos}
                            </p>
                        )}
                        {bloqueado && (
                            <p className="text-red-600 dark:text-red-400 text-sm font-semibold">
                                ⏳ Bloqueado. Intentá en {formatTiempo(tiempoRestante)} min.
                            </p>
                        )}
                    </div>

                    <div className="mt-4 text-center text-sm text-gray-500 dark:text-neutral-400">
                        ¿No tenés cuenta?{" "}
                        <span
                            className="text-black dark:text-white font-semibold hover:underline cursor-pointer"
                            onClick={() => navigate("/")}
                        >
              Regístrate desde el inicio
            </span>
                    </div>
                </div>

                {/* Columna imagen (solo md+) */}
                <div className="hidden md:flex justify-center items-center bg-gray-50 dark:bg-neutral-950">
                    <img
                        src="/login.gif"
                        alt="Pantalla de ejemplo del editor de clases"
                        className="w-full max-w-md"
                        loading="lazy"
                    />
                </div>
            </div>
        </div>
    );
}
