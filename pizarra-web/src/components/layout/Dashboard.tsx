import {
    FolderKanban,
    Users,
    UserPlus,
    MessageCircle,
    Info
} from "lucide-react";
import React from "react";

export default function Dashboard() {
    return (
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6 space-y-8">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800">📊 Panel general</h2>

            {/* 🧠 Introducción / aviso */}
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-xl shadow-sm">
                <div className="flex items-start gap-3">
                    <div className="text-yellow-600 shrink-0 pt-[2px]">
                        <Info className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                    </div>
                    <div className="text-sm sm:text-[15px] text-yellow-900 space-y-1">
                        <p className="font-medium">¡Bienvenido a tu panel!</p>
                        <p className="leading-relaxed">
                            Aquí podrás gestionar tus <strong>pizarras</strong>, colaborar con otros usuarios,
                            revisar tus <strong>invitaciones</strong> pendientes y ver tus <strong>mensajes</strong> recientes.
                            Todo desde un solo lugar.
                        </p>
                    </div>
                </div>
            </div>

            {/* Grid de estadísticas */}
            <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                <Card color="blue"   icon={<FolderKanban className="w-6 h-6" />}   label="Proyectos"      value={12} />
                <Card color="green"  icon={<Users className="w-6 h-6" />}          label="Colaboraciones" value={5} />
                <Card color="yellow" icon={<UserPlus className="w-6 h-6" />}       label="Invitaciones"   value={3} />
                <Card color="purple" icon={<MessageCircle className="w-6 h-6" />}  label="Mensajes"       value={27} />
            </div>

            {/* Guía rápida de uso */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200 shadow-sm space-y-4">
                <h3 className="text-base sm:text-lg font-semibold text-gray-800">🚀 ¿Cómo empezar?</h3>

                <ul className="space-y-3 text-gray-700 text-sm sm:text-[15px]">
                    <li><span className="font-medium">1. Crea una pizarra:</span> Ve a <strong>Mis Proyectos</strong> y haz clic en “Nueva Pizarra”.</li>
                    <li><span className="font-medium">2. Invita a tus colaboradores:</span> Comparte el enlace del proyecto o añade correos manualmente.</li>
                    <li><span className="font-medium">3. Escribe y dibuja en tiempo real:</span> Los cambios se guardan automáticamente.</li>
                    <li><span className="font-medium">4. Consulta el historial:</span> Revisa últimos cambios y autores.</li>
                </ul>

                <p className="text-xs sm:text-sm text-gray-500 pt-1">
                    ¿Tienes dudas? Pronto agregaremos un centro de ayuda interactivo 😉
                </p>
            </div>
        </div>
    );
}

function Card({
                  icon,
                  label,
                  value,
                  color
              }: {
    icon: React.ReactNode;
    label: string;
    value: number;
    color: "blue" | "green" | "yellow" | "purple";
}) {
    const bgColors: Record<string, string> = {
        blue: "bg-blue-100 text-blue-700",
        green: "bg-green-100 text-green-700",
        yellow: "bg-yellow-100 text-yellow-700",
        purple: "bg-purple-100 text-purple-700",
    };

    return (
        <article
            className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm transition-transform hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 focus-within:ring-2 focus-within:ring-blue-300"
            tabIndex={0}
            aria-label={`${label}: ${value}`}
        >
            <div className="flex items-center gap-4">
                <div className={`${bgColors[color]} p-3 rounded-full`} aria-hidden="true">
                    {icon}
                </div>
                <div>
                    <p className="text-xs sm:text-sm text-gray-500">{label}</p>
                    <p className="text-lg sm:text-xl font-bold text-gray-800">{value}</p>
                </div>
            </div>
        </article>
    );
}
