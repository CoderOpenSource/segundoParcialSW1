// src/utils/socket.ts
import { io } from "socket.io-client";

// Gracias al proxy en vite.config.ts, no hace falta poner el host
const socket = io({
    transports: ["websocket"], // Fuerza conexión por WebSocket
    autoConnect: true,         // Se conecta automáticamente
});

export default socket;
