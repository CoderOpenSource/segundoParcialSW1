// src/types/auth.ts

export interface Usuario {
    id: string;
    nombre: string;
    correo: string;
    fotoPerfil: string | null;   // puede venir null si no subió foto
    rolId: number;               // id numérico del rol
    rolNombre: string;           // nombre legible del rol
}

export interface LoginResponse {
    mensaje: string;   // "Inicio de sesión exitoso."
    token: string;
    usuario: Usuario;
}

export interface MensajeResponse {
    mensaje: string;
}
