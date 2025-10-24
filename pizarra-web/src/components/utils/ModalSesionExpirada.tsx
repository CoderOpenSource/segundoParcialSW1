import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function ModalSesionExpirada({
                                                visible,
                                                onCerrar,
                                            }: {
    visible: boolean;
    onCerrar: () => void;
}) {
    const navigate = useNavigate();

    const handleCerrarSesion = () => {
        localStorage.removeItem("token");
        onCerrar(); // Si quieres cerrar el modal por estética
        navigate("/login");
    };

    useEffect(() => {
        if (visible) {
            const timer = setTimeout(() => {
                handleCerrarSesion(); // Auto redirige si pasan 6 segs
            }, 6000);
            return () => clearTimeout(timer);
        }
    }, [visible]);

    if (!visible) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm animate-fadeIn">
                <h2 className="text-lg font-bold text-gray-800">⚠️ Sesión expirada</h2>
                <p className="text-gray-600 mt-2 text-sm">
                    Por seguridad, tu sesión ha finalizado. Por favor inicia sesión nuevamente.
                </p>
                <button
                    className="mt-4 bg-black text-white px-4 py-2 rounded hover:bg-gray-900 transition"
                    onClick={handleCerrarSesion}
                >
                    Ir al login
                </button>
            </div>
        </div>
    );
}
