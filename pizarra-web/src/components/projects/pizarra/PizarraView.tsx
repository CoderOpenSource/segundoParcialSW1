import { Stage, Layer, Rect, Circle, Text, Group } from "react-konva";
import { useParams } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { ClipLoader } from "react-spinners";
import { toast} from "react-toastify";
import ModalSesionExpirada from "../../utils/ModalSesionExpirada";
import { useNavigate } from "react-router-dom";
import { useRef } from "react";
import socket from "../../../utils/socket";


interface ObjetoPizarra {
    tipo: "rect" | "circle" | "text" | "line" | "star";
    x: number;
    y: number;
    width?: number;
    height?: number;
    radius?: number;
    texto?: string;
    color: string;
}

export default function PizarraView() {
    const {uuid} = useParams();
    const [objetos, setObjetos] = useState<ObjetoPizarra[]>([]);
    const [cargando, setCargando] = useState(true);
    const [seleccionado, setSeleccionado] = useState<number | null>(null);
    const [historial, setHistorial] = useState<ObjetoPizarra[][]>([]);
    const [futuro, setFuturo] = useState<ObjetoPizarra[][]>([]);
    const [toolsY, setToolsY] = useState(0);
    const [guardando, setGuardando] = useState(false);
    const [sesionExpirada, setSesionExpirada] = useState(false);
    const navigate = useNavigate();
    const [bloqueos, setBloqueos] = useState<Record<number, { socketId: string, username: string }>>({});
    const [exportando, setExportando] = useState(false);

    const stageHeight = 700;
    const herramientas = ["rect", "circle", "text", "line", "star"];

    useEffect(() => {
        const fetchContenido = async () => {
            try {
                const token = localStorage.getItem("token");
                const res = await fetch(`http://localhost:3000/api/pizarra/${uuid}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                const data = await res.json();
                console.log("📥 Contenido recibido del backend:", data); // 👈 Agregado

                if (res.status === 401) {
                    setSesionExpirada(true);
                    return;
                }

                if (!res.ok) throw new Error(data.mensaje);

                const contenido = JSON.parse(data.contenido || '{"objetos": []}');
                if (!contenido.objetos || !Array.isArray(contenido.objetos)) {
                    setObjetos([]);
                } else {
                    setObjetos(contenido.objetos);
                }

            } catch (err) {
                console.error("❌ Error al cargar la pizarra:", err);
                setObjetos([]);
            } finally {
                setCargando(false);
            }
        };


        fetchContenido();
    }, [uuid]);

    useEffect(() => {
        if (!uuid) return;

        const datosUsuario = localStorage.getItem("usuario");
        console.log(datosUsuario);
        const usuario = datosUsuario ? JSON.parse(datosUsuario) : null;
        console.log(usuario);
        if (usuario?.nombre && usuario.nombre.trim() !== "") {
            console.log("✅ Enviando nombre:", usuario.nombre);
            socket.emit("usuario:identificarse", {
                username: usuario.nombre,
            });
        }


        // 👥 Unirse a la sala de la pizarra
        socket.emit("pizarra:unirse", uuid);

        // 👂 Escuchar cuando OTRO usuario hace un cambio
        const handleRecibir = (objetoActualizado: { index: number; nuevo: ObjetoPizarra }) => {
            console.log("📥 Cambio recibido:", objetoActualizado);

            setObjetos((prev) => {
                const nuevos = [...prev];
                nuevos[objetoActualizado.index] = objetoActualizado.nuevo;
                return nuevos;
            });
        };

        socket.on("pizarra:recibir", handleRecibir);

        return () => {
            socket.off("pizarra:recibir", handleRecibir);
            socket.emit("pizarra:salir", uuid);
        };
    }, [uuid]);


    const guardarHistorial = useCallback((nuevoEstado: ObjetoPizarra[]) => {
        setHistorial((prev) => [...prev, objetos]);
        setFuturo([]);
        setObjetos(nuevoEstado);
    }, [objetos]);

    const handleGuardar = async () => {
        try {
            setGuardando(true);
            const token = localStorage.getItem("token");

            const res = await fetch(`http://localhost:3000/api/pizarra/${uuid}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    contenido: { objetos }, // ✅ Ya no hacemos stringify aquí
                }),
            });

            const data = await res.json();

            if (res.status === 401) {
                setSesionExpirada(true);
                return;
            }

            console.log("📤 Respuesta al guardar:", data);

            if (!res.ok) {
                throw new Error(data.mensaje || "Error al guardar");
            }

            toast.success("✅ Cambios guardados correctamente");
        } catch (error) {
            toast.error("❌ Error al guardar los cambios");
            console.error(error);
        } finally {
            setGuardando(false);
        }
    };

    const handleDragMove = (e: any, index: number) => {
        const { x, y } = e.target.position();
        const nuevos = [...objetos];
        nuevos[index] = { ...nuevos[index], x, y };
        setObjetos(nuevos); // 🔄 Actualiza localmente mientras se mueve

        socket.emit("pizarra:actualizar", {
            uuidProyecto: uuid,
            objeto: {
                index,
                nuevo: nuevos[index],
            },
        });
    };


    const agregarObjeto = (tipo: ObjetoPizarra["tipo"]) => {
        const nuevo: ObjetoPizarra =
            tipo === "rect"
                ? {tipo, x: 40, y: 40, width: 80, height: 60, color: "#f87171"}
                : tipo === "circle"
                    ? {tipo, x: 40, y: 140, radius: 30, color: "#60a5fa"}
                    : tipo === "text"
                        ? {tipo, x: 40, y: 240, texto: "Texto", color: "#22c55e"}
                        : tipo === "line"
                            ? {tipo, x: 40, y: 340, width: 100, height: 0, color: "#8b5cf6"}
                            : {tipo, x: 40, y: 440, radius: 40, color: "#facc15"}; // star
        guardarHistorial([...objetos, nuevo]);
    };

    const handleDragEnd = (e: any, index: number) => {
        const { x, y } = e.target.position();
        const nuevos = [...objetos];
        nuevos[index] = { ...nuevos[index], x, y };

        guardarHistorial(nuevos);

        // 🔌 Emitir por socket
        socket.emit("pizarra:actualizar", {
            uuidProyecto: uuid,
            objeto: {
                index,
                nuevo: nuevos[index],
            },
        });
    };

    const bloquearObjeto = (nuevoIndex: number) => {
        if (seleccionado !== null && seleccionado !== nuevoIndex) {
            socket.emit("pizarra:liberar", { uuidProyecto: uuid, index: seleccionado });
        }

        setSeleccionado(nuevoIndex);
        socket.emit("pizarra:bloquear", { uuidProyecto: uuid, index: nuevoIndex });
    };

    const handleTextDblClick = (index: number) => {
        setSeleccionado(index); // 👈 Asegura que se seleccione
        const nuevoTexto = prompt("Editar texto:", objetos[index].texto || "");
        if (nuevoTexto !== null) {
            const nuevos = [...objetos];
            nuevos[index].texto = nuevoTexto;
            guardarHistorial(nuevos);
        }
    };


    const eliminarSeleccionado = () => {
        if (seleccionado !== null) {
            const nuevos = objetos.filter((_, i) => i !== seleccionado);
            guardarHistorial(nuevos);
            setSeleccionado(null);
        }
    };

    const undo = () => {
        if (historial.length > 0) {
            const anterior = historial[historial.length - 1];
            setFuturo((f) => [objetos, ...f]);
            setHistorial((h) => h.slice(0, h.length - 1));
            setObjetos(anterior);
        }
    };

    const redo = () => {
        if (futuro.length > 0) {
            const siguiente = futuro[0];
            setHistorial((h) => [...h, objetos]);
            setFuturo((f) => f.slice(1));
            setObjetos(siguiente);
        }
    };

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.ctrlKey && e.key === "z") undo();
            if (e.ctrlKey && e.key === "y") redo();
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [undo, redo]);

    const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
        e.evt.preventDefault();
        const direction = e.evt.deltaY > 0 ? -30 : 30;
        const totalHeight = herramientas.length * 70 + 50;
        const lowerLimit = Math.min(0, stageHeight - totalHeight);
        const newY = toolsY + direction;
        setToolsY(Math.max(lowerLimit, Math.min(0, newY)));
    };
    useEffect(() => {
        const handleBloqueado = ({ index, socketId, username }: { index: number; socketId: string; username: string }) => {
            setBloqueos((prev) => ({ ...prev, [index]: { socketId, username } }));
        };


        const handleLiberado = ({ index }: { index: number }) => {
            setBloqueos((prev) => {
                const actualizado = { ...prev };
                delete actualizado[index];
                return actualizado;
            });
        };

        socket.on("pizarra:bloqueado", handleBloqueado);
        socket.on("pizarra:liberado", handleLiberado);

        return () => {
            socket.off("pizarra:bloqueado", handleBloqueado );
            socket.off("pizarra:liberado", handleLiberado);
        };
    }, []);


    const contenedorRef = useRef<HTMLDivElement>(null);
    const [anchoCanvas, setAnchoCanvas] = useState<number>(1200);
    const [altoCanvas, setAltoCanvas] = useState<number>(window.innerHeight - 64); // header = 64px

    useEffect(() => {
        const actualizarTamanos = () => {
            if (contenedorRef.current) {
                setAnchoCanvas(contenedorRef.current.offsetWidth-130);
                setAltoCanvas(window.innerHeight - 64); // 64px de header
            }
        };

        actualizarTamanos();
        window.addEventListener("resize", actualizarTamanos);
        return () => window.removeEventListener("resize", actualizarTamanos);
    }, []);

    const handleExportarFlutter = async () => {
        try {
            setExportando(true);
            const token = localStorage.getItem("token");

            const res = await fetch(`http://localhost:3000/api/exportar/flutter/${uuid}`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!res.ok) throw new Error("Error al exportar el proyecto");

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);

            // ✅ Creamos link y forzamos descarga
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", "proyecto_flutter.zip");
            document.body.appendChild(link);
            link.click();
            link.remove();

            // ✅ Mostramos el toast DESPUÉS de click
            toast.success("✅ Exportación completada");
        } catch (error) {
            console.error("❌ Error al exportar:", error);
            toast.error("Error al exportar el proyecto");
        } finally {
            setExportando(false);
        }
    };


    const handleImportarImagen = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setGuardando(true);
            console.log("📤 Subiendo imagen...");

            const formData = new FormData();
            formData.append("imagen", file);

            const token = localStorage.getItem("token");
            console.log("🔐 Token:", token);

            const res = await fetch(`http://localhost:3000/api/importar/imagen/${uuid}`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await res.json();
            console.log("📥 Respuesta del backend:", data);

            if (res.status === 401) {
                console.warn("🔒 Sesión expirada");
                setSesionExpirada(true);
                return;
            }

            if (!res.ok) {
                console.error("❌ Error de backend:", data.mensaje);
                throw new Error(data.mensaje || "Error al importar imagen");
            }

            // ✅ Manejo robusto de posibles formatos
            let objetosImportados = [];

            if (Array.isArray(data.objetos)) {
                objetosImportados = data.objetos;
            } else if (data.objetos && Array.isArray(data.objetos.objetos)) {
                objetosImportados = data.objetos.objetos;
            }

            if (objetosImportados.length > 0) {
                guardarHistorial([...objetosImportados]); // ⬅️ limpieza intencional
                toast.success("✅ Boceto importado correctamente");
            } else {
                console.error("❌ Formato inesperado:", data);
                throw new Error("La respuesta del servidor no tiene objetos válidos");
            }

        } catch (error) {
            console.error("❌ Error al importar boceto:", error);
            toast.error("Error al importar el boceto");
        } finally {
            setGuardando(false);
            console.log("✅ Finalizado el proceso de importación");
        }
    };





    return (
        <div className="flex flex-col h-screen bg-gray-100">
            {/* HEADER */}
            <header className="h-16 bg-white shadow flex items-center justify-between px-6 border-b">
                <h1 className="text-lg font-semibold text-gray-700">✏️ Mi Pizarra</h1>
                <label className="text-sm text-indigo-600 hover:underline cursor-pointer">
                    📷 Importar Boceto
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleImportarImagen}
                        className="hidden"
                    />
                </label>

                <div className="flex items-center gap-4">
                    <button
                        onClick={handleExportarFlutter}
                        className="text-sm text-purple-600 hover:underline"
                    >
                        ⬇️ Exportar Flutter
                    </button>


                    <button onClick={undo} className="text-sm text-blue-600 hover:underline">↩️ Deshacer</button>
                    <button onClick={redo} className="text-sm text-blue-600 hover:underline">↪️ Rehacer</button>
                    <button onClick={eliminarSeleccionado} disabled={seleccionado === null}
                            className="text-sm text-red-500 hover:underline disabled:opacity-40">🗑️ Eliminar
                    </button>
                    <button onClick={handleGuardar} className="text-sm text-green-600 hover:underline">💾 Guardar
                    </button>
                </div>
            </header>

            {/* CONTENIDO */}
            <div className="flex flex-1">
                {/* HERRAMIENTAS */}
                <aside className="w-48 bg-white p-4 border-r shadow-md">
                    <h2 className="text-sm font-semibold text-gray-600 mb-4">🛠️ Herramientas</h2>
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 cursor-pointer" onClick={() => agregarObjeto("rect")}>
                            <div className="w-6 h-4 bg-red-400" />
                            <span className="text-sm">Rectángulo</span>
                        </div>
                        <div className="flex items-center gap-2 cursor-pointer" onClick={() => agregarObjeto("circle")}>
                            <div className="w-5 h-5 rounded-full bg-blue-400" />
                            <span className="text-sm">Círculo</span>
                        </div>
                        <div className="flex items-center gap-2 cursor-pointer" onClick={() => agregarObjeto("text")}>
                            <span className="text-green-500 text-lg font-bold">T</span>
                            <span className="text-sm">Texto</span>
                        </div>
                        <div className="flex items-center gap-2 cursor-pointer" onClick={() => agregarObjeto("line")}>
                            <div className="h-0.5 w-8 bg-purple-500" />
                            <span className="text-sm">Línea</span>
                        </div>
                        <div className="flex items-center gap-2 cursor-pointer" onClick={() => agregarObjeto("star")}>
                            <div className="w-6 h-6 rounded-full bg-yellow-400" />
                            <span className="text-sm">Estrella</span>
                        </div>
                    </div>
                </aside>

                {/* PIZARRA */}
                <main className="flex-1 overflow-hidden" ref={contenedorRef}>
                    <Stage width={anchoCanvas} height={altoCanvas} className="bg-gray-100">


                        <Layer>
                            {objetos.map((obj, index) => {
                                const bloqueoInfo = bloqueos[index];
                                const estaBloqueado = bloqueoInfo && bloqueoInfo.socketId !== socket.id;
                                const isSelected = seleccionado === index;

                                switch (obj.tipo) {
                                    case "rect":
                                        return (
                                            <Group key={index}>
                                                <Rect
                                                    x={obj.x}
                                                    y={obj.y}
                                                    width={obj.width}
                                                    height={obj.height}
                                                    fill={obj.color}
                                                    stroke={isSelected ? "black" : undefined}
                                                    strokeWidth={isSelected ? 2 : 0}
                                                    draggable={!estaBloqueado}
                                                    onClick={() => {
                                                        if (estaBloqueado) return;
                                                        bloquearObjeto(index);
                                                    }}

                                                    onTap={() => {
                                                        if (estaBloqueado) return;
                                                        setSeleccionado(index);
                                                        socket.emit("pizarra:bloquear", { uuidProyecto: uuid, index });
                                                    }}
                                                    onDblClick={() => {
                                                        if (estaBloqueado) return;
                                                        setSeleccionado(index);
                                                        socket.emit("pizarra:bloquear", { uuidProyecto: uuid, index });
                                                    }}
                                                    onDragMove={(e) => handleDragMove(e, index)}
                                                    onDragEnd={(e) => {
                                                        handleDragEnd(e, index);
                                                        socket.emit("pizarra:liberar", { uuidProyecto: uuid, index });
                                                    }}
                                                />
                                                {bloqueoInfo && bloqueoInfo.socketId !== socket.id && (

                                                    <Text
                                                        x={obj.x}
                                                        y={obj.y - 20}
                                                        text={`🔒 ${bloqueoInfo.username}`}
                                                        fontSize={12}
                                                        fill="gray"
                                                    />
                                                )}
                                            </Group>
                                        );

                                    case "circle":
                                        return (
                                            <Circle
                                                key={index}
                                                x={obj.x}
                                                y={obj.y}
                                                radius={obj.radius}
                                                fill={obj.color}
                                                stroke={isSelected ? "black" : undefined}
                                                strokeWidth={isSelected ? 2 : 0}
                                                draggable={!estaBloqueado}
                                                onClick={() => {
                                                    if (estaBloqueado) return;
                                                    bloquearObjeto(index);
                                                }}

                                                onTap={() => {
                                                    if (estaBloqueado) return;
                                                    setSeleccionado(index);
                                                    socket.emit("pizarra:bloquear", { uuidProyecto: uuid, index });
                                                }}
                                                onDblClick={() => {
                                                    if (estaBloqueado) return;
                                                    setSeleccionado(index);
                                                    socket.emit("pizarra:bloquear", { uuidProyecto: uuid, index });
                                                }}
                                                onDragMove={(e) => handleDragMove(e, index)}
                                                onDragEnd={(e) => {
                                                    handleDragEnd(e, index);
                                                    socket.emit("pizarra:liberar", { uuidProyecto: uuid, index });
                                                }}
                                            />
                                        );

                                    case "text":
                                        return (
                                            <Text
                                                key={index}
                                                x={obj.x}
                                                y={obj.y}
                                                text={obj.texto || ""}
                                                fontSize={18}
                                                fill={obj.color}
                                                draggable={!estaBloqueado}
                                                stroke={isSelected ? "black" : undefined}
                                                strokeWidth={isSelected ? 1 : 0}
                                                onClick={() => {
                                                    if (estaBloqueado) return;
                                                    bloquearObjeto(index);
                                                }}

                                                onTap={() => {
                                                    if (estaBloqueado) return;
                                                    setSeleccionado(index);
                                                    socket.emit("pizarra:bloquear", { uuidProyecto: uuid, index });
                                                }}
                                                onDblClick={() => {
                                                    if (estaBloqueado) return;
                                                    setSeleccionado(index);
                                                    handleTextDblClick(index);
                                                    socket.emit("pizarra:bloquear", { uuidProyecto: uuid, index });
                                                }}
                                                onDragEnd={(e) => {
                                                    handleDragEnd(e, index);
                                                    socket.emit("pizarra:liberar", { uuidProyecto: uuid, index });
                                                }}
                                            />
                                        );

                                    default:
                                        return null;
                                }
                            })}
                        </Layer>


                    </Stage>
                </main>
            </div>

            {(guardando || exportando) && (
                <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
                    <ClipLoader size={60} color="#ffffff" />
                </div>
            )}


            <ModalSesionExpirada
                visible={sesionExpirada}
                onCerrar={() => {
                    setSesionExpirada(false);
                    localStorage.removeItem("token");
                    navigate("/login");
                }}
            />
        </div>
    );

}