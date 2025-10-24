// src/views/invitaciones/VistaAceptarInvitacion.tsx
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Loader2 } from "lucide-react";
import { getToken } from "../../utils/authStorage";

type Estado = "verificando" | "valido" | "invalido";

export default function VistaAceptarInvitacion() {
    const { token } = useParams();
    const navigate = useNavigate();

    const [estado, setEstado] = useState<Estado>("verificando");
    const [proyecto, setProyecto] = useState<any>(null);
    const [enviando, setEnviando] = useState(false);
    const [haySesion, setHaySesion] = useState<boolean>(false);

    useEffect(() => {
        setHaySesion(!!getToken());
    }, []);

    useEffect(() => {
        const verificarToken = async () => {
            try {
                const res = await fetch(`http://localhost:3000/api/proyectos/invitacion/${token}`);
                const data = await res.json();

                if (!res.ok) throw new Error(data.mensaje);
                setProyecto(data);
                setEstado("valido");
            } catch (err) {
                console.error(err);
                setEstado("invalido");
            }
        };

        if (token) verificarToken();
    }, [token]);

    const aceptarInvitacion = async () => {
        // Si no hay sesión, lo llevamos a home para que inicie sesión / se registre
        if (!haySesion) {
            toast.info("Inicia sesión para unirte al proyecto.");
            navigate("/");
            return;
        }

        try {
            setEnviando(true);
            const tokenAuth = getToken();
            const res = await fetch(`http://localhost:3000/api/proyectos/invitacion/${token}/aceptar`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${tokenAuth}`,
                },
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.mensaje);

            toast.success("✅ Te has unido al proyecto con éxito");
            // si backend devuelve el uuid del proyecto, navegamos directo a su detalle
            const destino = data?.proyecto?.uuid ? `/main/proyectos/${data.proyecto.uuid}` : "/main";
            navigate(destino);
        } catch (err) {
            console.error("❌ Error al aceptar invitación:", err);
            toast.error("No se pudo aceptar la invitación");
        } finally {
            setEnviando(false);
        }
    };

    if (estado === "verificando") {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center px-4">
                <div className="flex items-center">
                    <Loader2 className="animate-spin w-8 h-8 sm:w-10 sm:h-10 text-indigo-600" />
                    <p className="ml-3 text-base sm:text-lg text-gray-600">Verificando invitación...</p>
                </div>
            </div>
        );
    }

    if (estado === "invalido") {
        return (
            <div className="min-h-screen flex items-center justify-center px-4">
                <div className="bg-white w-full max-w-md p-6 sm:p-8 rounded-xl shadow-lg text-center">
                    <h2 className="text-xl sm:text-2xl font-bold text-red-600 mb-3 sm:mb-4">
                        ❌ Enlace inválido o expirado
                    </h2>
                    <p className="text-gray-600 mb-5 sm:mb-6">
                        Este enlace ya no es válido. Verifica con quien te invitó o revisa si ya fue usado.
                    </p>
                    <button
                        onClick={() => navigate(haySesion ? "/main" : "/")}
                        className="w-full px-5 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition"
                    >
                        Ir al {haySesion ? "panel" : "inicio"}
                    </button>
                </div>
            </div>
        );
    }

    // estado === "valido"
    return (
        <div className="min-h-screen flex items-center justify-center px-4 py-8 sm:py-10 bg-gradient-to-br from-indigo-50 to-white">
            <div className="bg-white shadow-2xl rounded-2xl w-full max-w-xl p-6 sm:p-8 text-center">
                <img
                    src="/invitacion.gif"
                    alt="Invitación"
                    className="w-20 h-20 sm:w-28 sm:h-28 mx-auto mb-4 sm:mb-6"
                />

                <h1 className="text-2xl sm:text-3xl font-extrabold text-indigo-700 mb-2 sm:mb-3">
                    ¡Has sido invitado!
                </h1>

                <p className="text-gray-700 text-base sm:text-lg mb-2">
                    Proyecto:{" "}
                    <span className="font-bold text-indigo-600">
            “{proyecto?.proyecto?.nombre}”
          </span>
                </p>

                {proyecto?.proyecto?.descripcion && (
                    <p className="text-gray-600 mb-2">{proyecto.proyecto.descripcion}</p>
                )}

                <p className="text-gray-600 mb-4 sm:mb-6">
                    Creado por:{" "}
                    <span className="font-semibold text-gray-800">{proyecto?.creador?.nombre}</span>
                    <br />
                    <span className="text-sm text-gray-500">{proyecto?.creador?.correo}</span>
                </p>

                {proyecto?.creador?.fotoPerfil && (
                    <img
                        src={proyecto.creador.fotoPerfil}
                        alt="Avatar del creador"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-full mx-auto mb-4 border-2 border-indigo-300 object-cover"
                    />
                )}

                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center mt-4 sm:mt-6">
                    <button
                        onClick={aceptarInvitacion}
                        disabled={enviando}
                        className="w-full sm:flex-1 px-6 py-3 bg-green-600 text-white text-base sm:text-lg rounded-lg hover:bg-green-700 transition disabled:opacity-60"
                    >
                        {enviando ? "Uniendo..." : "✅ Unirme al proyecto"}
                    </button>

                    <button
                        onClick={() => navigate(haySesion ? "/main" : "/")}
                        className="w-full sm:flex-1 px-6 py-3 bg-gray-300 text-gray-800 text-base sm:text-lg rounded-lg hover:bg-gray-400 transition"
                    >
                        🚫 Rechazar
                    </button>
                </div>

                {/* Nota para usuarios sin sesión */}
                {!haySesion && (
                    <p className="mt-4 text-xs sm:text-sm text-gray-500">
                        Para unirte, primero inicia sesión o crea una cuenta.
                    </p>
                )}
            </div>
        </div>
    );
}
