// src/services/auth.service.ts
import { apiFetch } from "../lib/http";
import type { LoginResponse, MensajeResponse } from "../types/auth";
import { saveAuth, clearAuth } from "../utils/authStorage";

/** Login contra el backend (NO guarda nada en localStorage) */
export function loginWithPassword(correo: string, password: string) {
    return apiFetch<LoginResponse>("/api/login", {
        method: "POST",
        body: JSON.stringify({ correo, password }),
        auth: false, // login no envía token
    });
}

/** Login + persistencia en localStorage (token + usuario) */
export async function loginAndStore(correo: string, password: string) {
    const data = await loginWithPassword(correo, password);
    saveAuth(data);
    return data;
}

/** Logout “frontend” (si hay endpoint, podés llamarlo antes) */
export async function logout() {
    // Si tu backend tuviera endpoint: await apiFetch("/api/logout", { method: "POST" });
    clearAuth();
    return Promise.resolve();
}

/** Otros endpoints (ej.: registro o verificación por código) */
export function solicitarCodigo(correo: string) {
    return apiFetch<MensajeResponse>("/api/solicitar-codigo", {
        method: "POST",
        body: JSON.stringify({ correo }),
        auth: false,
    });
}

export function verificarCodigo(correo: string, codigo: string) {
    return apiFetch<LoginResponse>("/api/verificar-codigo", {
        method: "POST",
        body: JSON.stringify({ correo, codigo }),
        auth: false,
    });
}
