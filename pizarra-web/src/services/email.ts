// src/services/email.ts

/**
 * Módulo utilitario para operaciones relacionadas a correo electrónico.
 * - Validación y normalización de email
 * - Solicitud de código de verificación al backend
 * - Verificación de código
 *
 * Usa VITE_API_URL si está disponible; si no, fallback a http://localhost:3000
 * (IMPORTANTE: DEFAULT_API_BASE es la RAÍZ. Los endpoints incluyen /api/...)
 */

export const EMAIL_ENDPOINTS = {
    solicitarCodigo: "/api/solicitar-codigo",
    verificarCodigo: "/api/verificar-codigo",
} as const;

export const DEFAULT_API_BASE =
    (typeof import.meta !== "undefined" &&
        (import.meta as any).env &&
        (import.meta as any).env.VITE_API_URL) ||
    "http://localhost:3000";

export type RequestOptions = {
    baseUrl?: string;
    signal?: AbortSignal;
    timeoutMs?: number; // timeout del request (ms)
    headers?: Record<string, string>;
};

export type ApiOk<T = unknown> = {
    ok: true;
    status: number;
    data: T;
};

export type ApiFail = {
    ok: false;
    status: number;
    message: string;
    raw?: unknown;
};

export type ApiResult<T = unknown> = ApiOk<T> | ApiFail;

export class EmailError extends Error {
    constructor(
        message: string,
        public readonly code:
            | "INVALID_EMAIL"
            | "EMPTY_EMAIL"
            | "INVALID_CODE"
            | "EMPTY_CODE"
            | "NETWORK"
            | "TIMEOUT"
            | "SERVER",
        public readonly status?: number
    ) {
        super(message);
        this.name = "EmailError";
    }
}

/* --------------------------- helpers básicos --------------------------- */

export function normalizeEmail(email: string): string {
    return (email ?? "").trim().toLowerCase();
}

export function isEmailValid(email: string): boolean {
    // Valida formato simple RFC5322-like sin ser excesivamente estricto
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(normalizeEmail(email));
}

export function isOtpCodeValid(code: string): boolean {
    return /^[0-9]{4}$/.test((code ?? "").trim());
}

function withTimeout(signal?: AbortSignal, timeoutMs = 12000): AbortSignal {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    if (signal) {
        if (signal.aborted) controller.abort();
        else signal.addEventListener("abort", () => controller.abort(), { once: true });
    }

    // Nota: el timer se limpia al abortar o al GC.
    return controller.signal;
}

function jsonSafe<T = any>(text: string): T | null {
    try {
        return JSON.parse(text) as T;
    } catch {
        return null;
    }
}

function buildUrl(base: string, path: string): string {
    const b = base.replace(/\/+$/, "");
    const p = path.startsWith("/") ? path : `/${path}`;
    return `${b}${p}`;
}

/* ------------------------- llamadas de alto nivel ------------------------- */

/**
 * Envía una solicitud para generar/enviar el código de verificación al correo indicado.
 * Devuelve ApiResult con data del backend (si la hay).
 */
export async function requestVerificationCode(
    email: string,
    opts: RequestOptions = {}
): Promise<ApiResult<{ mensaje?: string }>> {
    const correo = normalizeEmail(email);

    if (!correo) {
        return {
            ok: false,
            status: 0,
            message: "El campo de correo no puede estar vacío.",
        };
    }
    if (!isEmailValid(correo)) {
        return {
            ok: false,
            status: 0,
            message: "El correo electrónico no es válido.",
        };
    }

    const baseUrl = opts.baseUrl ?? DEFAULT_API_BASE;
    const url = buildUrl(baseUrl, EMAIL_ENDPOINTS.solicitarCodigo);
    const signal = withTimeout(opts.signal, opts.timeoutMs ?? 12000);

    try {
        const res = await fetch(url, {
            method: "POST",
            signal,
            headers: {
                "Content-Type": "application/json",
                ...(opts.headers ?? {}),
            },
            body: JSON.stringify({ correo }),
        });

        const rawText = await res.text();
        const body = jsonSafe<{ mensaje?: string }>(rawText) ?? ({} as any);

        if (!res.ok) {
            const msg =
                res.status === 409
                    ? "Este correo ya está registrado. Intenta iniciar sesión."
                    : body?.mensaje || `Error al enviar el código (HTTP ${res.status}).`;

            return { ok: false, status: res.status, message: msg, raw: body };
        }

        return { ok: true, status: res.status, data: body };
    } catch (err: any) {
        if (err?.name === "AbortError") {
            return {
                ok: false,
                status: 0,
                message: "Tiempo de espera agotado. Intenta de nuevo.",
                raw: err,
            };
        }
        return {
            ok: false,
            status: 0,
            message: "No se pudo conectar con el servidor. Intenta de nuevo.",
            raw: err,
        };
    }
}

/**
 * Verifica el código OTP para el correo dado.
 * Devuelve ApiResult con data del backend (si la hay).
 */
export async function verifyCode<
    TData extends { mensaje?: string } = { mensaje?: string }
>(
    email: string,
    code: string,
    opts: RequestOptions = {}
): Promise<ApiResult<TData>> {
    const correo = normalizeEmail(email);
    const codigo = (code ?? "").trim();

    if (!correo) {
        return { ok: false, status: 0, message: "El campo de correo no puede estar vacío." };
    }
    if (!isEmailValid(correo)) {
        return { ok: false, status: 0, message: "El correo electrónico no es válido." };
    }
    if (!codigo) {
        return { ok: false, status: 0, message: "El código no puede estar vacío." };
    }
    if (!isOtpCodeValid(codigo)) {
        return { ok: false, status: 0, message: "El código debe tener 4 dígitos." };
    }

    const baseUrl = opts.baseUrl ?? DEFAULT_API_BASE;
    const url = buildUrl(baseUrl, EMAIL_ENDPOINTS.verificarCodigo);
    const signal = withTimeout(opts.signal, opts.timeoutMs ?? 12000);

    try {
        const res = await fetch(url, {
            method: "POST",
            signal,
            headers: {
                "Content-Type": "application/json",
                ...(opts.headers ?? {}),
            },
            body: JSON.stringify({ correo, codigo }),
        });

        const rawText = await res.text();
        const body = jsonSafe<TData>(rawText) ?? ({} as any);

        if (!res.ok) {
            const msg = (body as any)?.mensaje || `Error al verificar (HTTP ${res.status}).`;
            return { ok: false, status: res.status, message: msg, raw: body };
        }

        return { ok: true, status: res.status, data: body };
    } catch (err: any) {
        if (err?.name === "AbortError") {
            return {
                ok: false,
                status: 0,
                message: "Tiempo de espera agotado. Intenta de nuevo.",
                raw: err,
            };
        }
        return {
            ok: false,
            status: 0,
            message: "No se pudo conectar con el servidor. Intenta de nuevo.",
            raw: err,
        };
    }
}

/* ----------------------------- azúcar sintáctico ----------------------------- */

/**
 * Lanza excepciones EmailError en lugar de ApiResult discriminado (solicitar código).
 */
export async function ensureVerificationCode(
    email: string,
    opts?: RequestOptions
): Promise<{ mensaje?: string }> {
    const res = await requestVerificationCode(email, opts);
    if (res.ok) return res.data;

    if (res.status === 0) {
        if (/vacío|vac\u00EDo/i.test(res.message))
            throw new EmailError(res.message, "EMPTY_EMAIL");
        if (/no es válido|no es valido/i.test(res.message))
            throw new EmailError(res.message, "INVALID_EMAIL");
        if (/tiempo de espera/i.test(res.message))
            throw new EmailError(res.message, "TIMEOUT");
        throw new EmailError(res.message, "NETWORK");
    }

    throw new EmailError(res.message, "SERVER", res.status);
}

/**
 * Lanza excepciones EmailError en lugar de ApiResult discriminado (verificar código).
 */
export async function ensureVerifyCode<TData extends { mensaje?: string } = { mensaje?: string }>(
    email: string,
    code: string,
    opts?: RequestOptions
): Promise<TData> {
    const res = await verifyCode<TData>(email, code, opts);
    if (res.ok) return res.data;

    if (res.status === 0) {
        if (/correo.+vac/i.test(res.message))
            throw new EmailError(res.message, "EMPTY_EMAIL");
        if (/correo.+no es válid|correo.+no es valid/i.test(res.message))
            throw new EmailError(res.message, "INVALID_EMAIL");
        if (/c[oó]digo.+vac/i.test(res.message))
            throw new EmailError(res.message, "EMPTY_CODE");
        if (/4 d[ií]gitos|4 digitos/i.test(res.message))
            throw new EmailError(res.message, "INVALID_CODE");
        if (/tiempo de espera/i.test(res.message))
            throw new EmailError(res.message, "TIMEOUT");
        throw new EmailError(res.message, "NETWORK");
    }

    throw new EmailError(res.message, "SERVER", res.status);
}
