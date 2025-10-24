// src/views/auth/Register.tsx
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useUI } from "../../context/UIContext";
import { useNavigate } from "react-router-dom";
import registroGif from "../../assets/register.gif";
import { crearUsuario, DEFAULT_API_BASE } from "../../services/usuarios.service";

export default function Register() {
    const { email, setEmail } = useUI();
    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirmar, setConfirmar] = useState("");
    const [fotoPerfil, setFotoPerfil] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [cargando, setCargando] = useState(false);
    const [disponible, setDisponible] = useState<null | boolean>(null);
    const [coinciden, setCoinciden] = useState(true);
    const [mostrarAvatares, setMostrarAvatares] = useState(false);
    const [fuerza, setFuerza] = useState<"" | "Débil" | "Media" | "Fuerte">("");
    const usernameRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);

    const avatares = useMemo(
        () => [
            { src: "/avatars/hacker.png", nombre: "Hacker" },
            { src: "/avatars/hombre.png", nombre: "Hombre" },
            { src: "/avatars/jugador.png", nombre: "Jugador" },
            { src: "/avatars/mujer.png", nombre: "Mujer" },
        ],
        []
    );

    // Autofocus inteligente
    useEffect(() => {
        const t = setTimeout(() => {
            if (!usernameRef.current?.value) usernameRef.current?.focus();
            else passwordRef.current?.focus();
        }, 60);
        return () => clearTimeout(t);
    }, []);

    function evaluarFuerza(pass: string): typeof fuerza {
        if (!pass) return "";
        if (pass.length < 6) return "Débil";
        if (/[A-Z]/.test(pass) && /\d/.test(pass) && /[^A-Za-z0-9]/.test(pass)) return "Fuerte";
        if (/\d/.test(pass) && pass.length >= 8) return "Media";
        return "Débil";
    }

    useEffect(() => {
        setFuerza(evaluarFuerza(password));
    }, [password]);

    useEffect(() => {
        setCoinciden(password === confirmar);
    }, [password, confirmar]);

    // Verificar disponibilidad del username (debounce 500ms)
    useEffect(() => {
        if (!username.trim()) {
            setDisponible(null);
            return;
        }
        const t = setTimeout(async () => {
            try {
                const base = DEFAULT_API_BASE.replace(/\/+$/, "");
                const res = await fetch(`${base}/api/verificar-nombre?nombre=${encodeURIComponent(username)}`);
                const data = await res.json();
                setDisponible(Boolean(data?.disponible));
            } catch {
                setDisponible(null);
            }
        }, 500);
        return () => clearTimeout(t);
    }, [username]);

    const puedeEnviar =
        !!email &&
        !!username &&
        !!password &&
        !!confirmar &&
        !!(fotoPerfil || "/avatars/hacker.png") &&
        coinciden &&
        disponible !== false
    const fuerzaPct = fuerza === "Fuerte" ? 100 : fuerza === "Media" ? 66 : fuerza === "Débil" ? 33 : 0;

    const onEnterSubmit = useCallback(
        (e: React.KeyboardEvent<HTMLDivElement>) => {
            if (e.key === "Enter" && puedeEnviar && !cargando) {
                e.preventDefault();
                handleSubmit();
            }
        },
        [puedeEnviar, cargando]
    );

    const handleSubmit = async () => {
        setMensaje("🔄 Registrando...");
        setCargando(true);

        const res = await crearUsuario(
            {
                nombre: username.trim(),
                password,
                confirmar, // el service valida coincidencia si lo pasamos
                correo: email,
                fotoPerfil: fotoPerfil || "/avatars/hacker.png",
                disponible: disponible ?? undefined,
            },
            { timeoutMs: 12000 }
        );

        setCargando(false);

        if (!res.ok) {
            setMensaje("❌ " + res.message);
            return;
        }

        setMensaje("✅ Usuario registrado correctamente.");
        setEmail("");
        setTimeout(() => navigate("/login"), 900);
    };

    return (
        <div className="min-h-screen relative overflow-hidden bg-gradient-to-b from-white to-neutral-100 dark:from-neutral-950 dark:to-neutral-900">
            {/* Decor */}
            <div className="pointer-events-none absolute inset-x-0 top-[-140px] h-[280px] bg-[radial-gradient(80%_60%_at_50%_100%,rgba(0,0,0,0.12),transparent)] dark:bg-[radial-gradient(80%_60%_at_50%_100%,rgba(255,255,255,0.08),transparent)]" />

            <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12" onKeyDown={onEnterSubmit}>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-center">
                    {/* Form */}
                    <div className="order-2 lg:order-1">
                        <div className="rounded-2xl border border-neutral-200/70 dark:border-neutral-800/80 bg-white/80 dark:bg-neutral-900/70 backdrop-blur-md shadow-xl">
                            <div className="px-5 sm:px-7 py-6 sm:py-8">
                                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                                    🧑 Crea tu cuenta
                                </h1>
                                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                                    Elegí un avatar, un nombre único y una buena contraseña.
                                </p>

                                {/* Avatar selector */}
                                <div className="mt-5 flex items-center gap-5 relative">
                                    {/* Seleccionado */}
                                    <div className="flex flex-col items-center">
                                        <img
                                            src={fotoPerfil || "/avatars/hacker.png"}
                                            alt="Avatar seleccionado"
                                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-black dark:border-white object-cover"
                                        />
                                        <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">Avatar seleccionado</p>
                                    </div>

                                    {/* Botón */}
                                    <button
                                        type="button"
                                        onClick={() => setMostrarAvatares((v) => !v)}
                                        className="px-4 py-2 rounded-xl bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 transition"
                                    >
                                        {mostrarAvatares ? "Cerrar selección" : "Seleccionar avatar"}
                                    </button>

                                    {/* Popover / Grid de avatares */}
                                    {mostrarAvatares && (
                                        <div className="absolute top-full left-0 mt-3 w-[min(92vw,560px)] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-4 grid grid-cols-4 sm:grid-cols-6 gap-4 z-10">
                                            {avatares.map((avatar, index) => (
                                                <button
                                                    key={index}
                                                    type="button"
                                                    onClick={() => {
                                                        setFotoPerfil(avatar.src);
                                                        setMostrarAvatares(false);
                                                    }}
                                                    className={`group rounded-full border-4 transition outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:focus-visible:ring-white/20 ${
                                                        fotoPerfil === avatar.src ? "border-blue-600 scale-105" : "border-transparent hover:border-neutral-400"
                                                    }`}
                                                    aria-label={`Elegir avatar ${avatar.nombre}`}
                                                >
                                                    <img
                                                        src={avatar.src}
                                                        alt={avatar.nombre}
                                                        className="w-16 h-16 sm:w-18 sm:h-18 rounded-full object-cover"
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Form fields */}
                                <div className="mt-6 space-y-4">
                                    {/* Correo */}
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Correo electrónico</label>
                                        <input
                                            type="text"
                                            value={email}
                                            disabled
                                            className="w-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl p-3 text-base text-neutral-500 dark:text-neutral-400 cursor-not-allowed"
                                        />
                                    </div>

                                    {/* Username */}
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Nombre de usuario</label>
                                        <input
                                            ref={usernameRef}
                                            type="text"
                                            placeholder="ej: samuel_dev"
                                            value={username}
                                            onChange={(e) => setUsername(e.target.value)}
                                            className="w-full border border-neutral-300 dark:border-neutral-700 bg-white/90 dark:bg-neutral-800/90 rounded-xl p-3 text-base text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/20"
                                        />
                                        {disponible !== null && (
                                            <p
                                                className={`text-sm mt-1 font-medium ${
                                                    disponible ? "text-green-600" : "text-red-600"
                                                }`}
                                            >
                                                {disponible ? "✅ Nombre disponible" : "❌ Ya está en uso"}
                                            </p>
                                        )}
                                    </div>

                                    {/* Password */}
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Contraseña</label>
                                        <input
                                            ref={passwordRef}
                                            type="password"
                                            placeholder="Contraseña"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full border border-neutral-300 dark:border-neutral-700 bg-white/90 dark:bg-neutral-800/90 rounded-xl p-3 text-base text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/20"
                                        />
                                        {fuerza && (
                                            <>
                                                <div className="mt-1 h-2 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                                                    <div
                                                        className={`h-full transition-all ${
                                                            fuerza === "Fuerte"
                                                                ? "bg-green-600"
                                                                : fuerza === "Media"
                                                                    ? "bg-yellow-500"
                                                                    : "bg-red-500"
                                                        }`}
                                                        style={{ width: `${fuerzaPct}%` }}
                                                    />
                                                </div>
                                                <p
                                                    className={`text-sm mt-1 font-medium ${
                                                        fuerza === "Fuerte"
                                                            ? "text-green-600"
                                                            : fuerza === "Media"
                                                                ? "text-yellow-600"
                                                                : "text-red-600"
                                                    }`}
                                                >
                                                    Seguridad: {fuerza}
                                                </p>
                                            </>
                                        )}
                                    </div>

                                    {/* Confirmar */}
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Confirmar contraseña</label>
                                        <input
                                            type="password"
                                            placeholder="Confirmar contraseña"
                                            value={confirmar}
                                            onChange={(e) => setConfirmar(e.target.value)}
                                            className="w-full border border-neutral-300 dark:border-neutral-700 bg-white/90 dark:bg-neutral-800/90 rounded-xl p-3 text-base text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/20"
                                        />
                                        {confirmar && !coinciden && (
                                            <p className="text-sm mt-1 font-medium text-red-600">
                                                ❌ Las contraseñas no coinciden
                                            </p>
                                        )}
                                    </div>

                                    {/* Mensaje */}
                                    {mensaje && (
                                        <div className="text-sm rounded-lg px-4 py-2 font-medium bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                                            {mensaje}
                                        </div>
                                    )}

                                    {/* Botón */}
                                    <button
                                        onClick={handleSubmit}
                                        disabled={cargando || !puedeEnviar}
                                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3
                               bg-black text-white hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed
                               dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 transition"
                                        aria-disabled={cargando || !puedeEnviar}
                                    >
                                        {cargando ? (
                                            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                                            </svg>
                                        ) : (
                                            "Registrarme"
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Imagen / visual */}
                    <div className="order-1 lg:order-2">
                        <div className="flex items-center justify-center">
                            <div className="relative">
                                <img
                                    src={registroGif}
                                    alt="Registro"
                                    className="w-full max-w-xs sm:max-w-sm md:max-w-md rounded-2xl shadow-2xl ring-1 ring-black/5 dark:ring-white/10"
                                />
                                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 translate-y-1/2
                                rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800
                                px-3 py-1 text-xs sm:text-sm font-semibold shadow">
                                    Configura tu perfil en minutos ✨
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer chiquito */}
                <p className="mt-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    ¿Ya tienes cuenta? <span className="underline decoration-dotted cursor-pointer" onClick={() => navigate("/login")}>Inicia sesión</span>.
                </p>
            </div>
        </div>
    );
}
