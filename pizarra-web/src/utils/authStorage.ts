// src/utils/authStorage.ts
import type { LoginResponse, Usuario } from "../types/auth";

const TOKEN_KEY = "token";
const USER_KEY  = "usuario";

export function saveAuth(data: LoginResponse) {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
}

export function getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
}

export function getUser(): Usuario | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;

    try {
        const user = JSON.parse(raw);
        // Validación mínima
        if (typeof user.id === "string" && typeof user.correo === "string") {
            return user as Usuario;
        }
        return null;
    } catch {
        return null;
    }
}

export function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}
