// src/lib/http.ts
export class HttpError extends Error {
    status: number;
    body?: unknown;
    constructor(message: string, status: number, body?: unknown) {
        super(message);
        this.name = "HttpError";
        this.status = status;
        this.body = body;
    }
}

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

// 👇 configuración global opcional (onUnauthorized)
type ApiConfig = { onUnauthorized?: () => void };
let apiConfig: ApiConfig = {};
export function configureApi(config: ApiConfig) { apiConfig = config; }

type ApiInit = RequestInit & { auth?: boolean };

export async function apiFetch<T>(path: string, init: ApiInit = {}): Promise<T> {
    const { auth = true, headers, ...rest } = init;

    const h = new Headers({ "Content-Type": "application/json" });
    if (headers) new Headers(headers).forEach((v, k) => h.set(k, v));
    if (auth) {
        const token = localStorage.getItem("token");
        if (token && !h.has("Authorization")) h.set("Authorization", `Bearer ${token}`);
    }

    const res = await fetch(`${BASE_URL}${path}`, { headers: h, ...rest });

    let body: unknown = null;
    try { body = await res.json(); } catch {}

    if (!res.ok) {
        const msg = (body as any)?.mensaje || res.statusText || "Error en la solicitud";
        // 👇 dispara callback global en 401
        if (res.status === 401 && apiConfig.onUnauthorized) apiConfig.onUnauthorized();
        throw new HttpError(msg, res.status, body);
    }
    return body as T;
}
