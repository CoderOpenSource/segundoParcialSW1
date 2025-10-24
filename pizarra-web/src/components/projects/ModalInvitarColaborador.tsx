import { X, Search, UserPlus } from "lucide-react";
import { useState, useMemo } from "react";
import debounce from "lodash.debounce";

interface UsuarioEncontrado {
    id: number;
    nombre: string;
    correo: string;
    fotoPerfil: string;
}

interface Props {
    onClose: () => void;
    onBuscar: (username: string) => void;
    onInvitar: (usuario: UsuarioEncontrado) => void;
    cargando: boolean;
    usuariosEncontrados: UsuarioEncontrado[];
}

export default function ModalInvitarColaborador({
                                                    onClose,
                                                    onBuscar,
                                                    onInvitar,
                                                    cargando,
                                                    usuariosEncontrados,
                                                }: Props) {
    const [username, setUsername] = useState("");

    // 🧠 Memoiza el debounce para que no se recree en cada render
    const debouncedBuscar = useMemo(() => debounce(onBuscar, 400), [onBuscar]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setUsername(value);

        if (value.trim()) {
            debouncedBuscar(value.trim());
        } else {
            debouncedBuscar.cancel(); // evita llamadas innecesarias
            onBuscar(""); // ⬅️ El padre lo interpretará como limpiar
        }

    };


    return (
        <div className="fixed inset-0 bg-black bg-opacity-30 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-white w-full max-w-md rounded-xl shadow-xl p-6 relative animate-fade-in">
                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 text-gray-500 hover:text-black"
                >
                    <X className="w-5 h-5" />
                </button>

                <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Search className="w-5 h-5" />
                    Buscar usuario
                </h2>

                <input
                    type="text"
                    placeholder="Escribe el nombre de usuario..."
                    value={username}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                {cargando && (
                    <p className="text-sm text-gray-500 mt-2 animate-pulse">
                        Buscando usuarios...
                    </p>
                )}

                {usuariosEncontrados.length > 0 && (
                    <div className="mt-6 space-y-4 max-h-72 overflow-y-auto pr-1">
                        {usuariosEncontrados.map((usuario) => (
                            <div
                                key={usuario.id}
                                className="p-4 border rounded-lg bg-gray-50 flex items-center gap-4"
                            >
                                <img
                                    src={usuario.fotoPerfil}
                                    alt="Avatar"
                                    className="w-14 h-14 rounded-full object-cover"
                                />
                                <div className="flex-1">
                                    <p className="font-semibold">{usuario.nombre}</p>
                                    <p className="text-sm text-gray-500">{usuario.correo}</p>
                                </div>
                                <button
                                    onClick={() => onInvitar(usuario)}
                                    className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition"
                                >
                                    <UserPlus className="w-4 h-4" />
                                    Invitar
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {!cargando && username && usuariosEncontrados.length === 0 && (
                    <p className="text-gray-500 text-sm mt-4">No se encontraron usuarios.</p>
                )}
            </div>
        </div>
    );
}
