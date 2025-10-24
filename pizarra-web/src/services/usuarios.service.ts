// src/services/usuarios.service.ts

import type {Usuario} from "../types/auth.ts";
import {apiFetch} from "../lib/http.ts";

/**
 * Service para registro de usuarios (sin apiFetch, sin token).
 * Usa VITE_API_URL como base y agrega /api/... a los endpoints.
 */

export const USUARIOS_ENDPOINTS = {
    crear: "/api/usuarios/crear-usuario",
} as const;

export const DEFAULT_API_BASE =
    (typeof import.meta !== "undefined" &&
        (import.meta as any).env &&
        (import.meta as any).env.VITE_API_URL) ||
    "http://localhost:3000";

export type RequestOptions = {
    baseUrl?: string;
    signal?: AbortSignal;
    timeoutMs?: number;
    headers?: Record<string, string>;
};

export type ApiOk<T = unknown> = { ok: true; status: number; data: T };
export type ApiFail = { ok: false; status: number; message: string; raw?: unknown };
export type ApiResult<T = unknown> = ApiOk<T> | ApiFail;

export type CrearUsuarioInput = {
    nombre: string;        // username
    password: string;
    confirmar?: string;    // opcional: si lo pasas, validamos que coincida
    correo: string;
    fotoPerfil: string;
    disponible?: boolean;  // opcional: si lo pasas y es false => error
};

export type CrearUsuarioResponse = {
    mensaje?: string;
    usuario?: {
        id: string | number;
        nombre: string;
        correo: string;
        fotoPerfil?: string | null;
    };
};

function buildUrl(base: string, path: string) {
    const b = base.replace(/\/+$/, "");
    const p = path.startsWith("/") ? path : `/${path}`;
    return `${b}${p}`;
}

function jsonSafe<T = any>(text: string): T | null {
    try { return JSON.parse(text) as T; } catch { return null; }
}

function withTimeout(signal?: AbortSignal, timeoutMs = 12000): AbortSignal {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), timeoutMs);
    if (signal) {
        if (signal.aborted) controller.abort();
        else signal.addEventListener("abort", () => controller.abort(), { once: true });
    }
    // timer se limpia por GC al abortar/terminar
    return controller.signal;
}

/** Validaciones locales para dar mensajes UX amigables (mismo tono que tu componente). */
function validarPayload(p: CrearUsuarioInput): string | null {
    const { nombre, password, confirmar, correo, fotoPerfil, disponible } = p;

    if (!nombre || !password || !correo || !fotoPerfil) {
        return "⚠️ Todos los campos son obligatorios.";
    }
    if (/\s/.test(nombre)) {
        return "❌ El nombre de usuario no debe tener espacios.";
    }
    if (typeof disponible === "boolean" && disponible === false) {
        return "❌ Ese nombre de usuario ya está registrado.";
    }
    if (typeof confirmar === "string" && password !== confirmar) {
        return "❌ Las contraseñas no coinciden.";
    }
    return null;
}

/**
 * Crea usuario contra el backend.
 * - Valida payload (mismos mensajes que usabas)
 * - Hace POST a /api/usuarios/crear-usuario
 */
export async function crearUsuario(
    payload: CrearUsuarioInput,
    opts: RequestOptions = {}
): Promise<ApiResult<CrearUsuarioResponse>> {
    // Validaciones previas
    const msg = validarPayload(payload);
    if (msg) return { ok: false, status: 0, message: msg };

    const baseUrl = opts.baseUrl ?? DEFAULT_API_BASE;
    const url = buildUrl(baseUrl, USUARIOS_ENDPOINTS.crear);
    const signal = withTimeout(opts.signal, opts.timeoutMs ?? 12000);

    try {
        const res = await fetch(url, {
            method: "POST",
            signal,
            headers: {
                "Content-Type": "application/json",
                ...(opts.headers ?? {}),
            },
            body: JSON.stringify({
                nombre: payload.nombre,
                password: payload.password,
                correo: payload.correo,
                fotoPerfil: payload.fotoPerfil,
            }),
        });

        const raw = await res.text();
        const body = jsonSafe<CrearUsuarioResponse>(raw) ?? ({} as any);

        if (!res.ok) {
            const message = body?.mensaje || "Error al registrar.";
            return { ok: false, status: res.status, message, raw: body };
        }

        return { ok: true, status: res.status, data: body };
    } catch (err: any) {
        if (err?.name === "AbortError") {
            return { ok: false, status: 0, message: "Tiempo de espera agotado. Intenta de nuevo.", raw: err };
        }
        return { ok: false, status: 0, message: "No se pudo conectar con el servidor. Intenta de nuevo.", raw: err };
    }
}

/** Versión que lanza error (por si prefieres try/catch con throw). */
export async function ensureCrearUsuario(
    payload: CrearUsuarioInput,
    opts?: RequestOptions
): Promise<CrearUsuarioResponse> {
    const res = await crearUsuario(payload, opts);
    if (res.ok) return res.data;
    throw new Error(res.message);
}
export async function obtenerPerfil(id: string): Promise<Usuario> {
    // auth: true por defecto → apiFetch agrega el Bearer automáticamente
    const data = await apiFetch<{ usuario: Usuario }>(`/api/usuarios/${id}`, {
        method: "GET",
    });
    return data.usuario;
}