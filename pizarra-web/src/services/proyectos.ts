// src/services/proyectos.ts
import { apiFetch } from "../lib/http";

/* =========== Tipos =========== */
export interface Proyecto {
    uuid: string;
    nombre: string;
    descripcion: string;
    fechaCreacion: string;     // campo custom del backend
    colaboradores?: number;    // contador en listados

    // timestamps/paranoid (si el backend los envía)
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;
}

export interface Colaborador {
    id: number;
    nombre: string;
    correo: string;
    fotoPerfil: string;
}

export interface ProyectoDetalle {
    uuid: string;
    nombre: string;
    descripcion: string;
    fechaCreacion: string;
    usuarioId?: number;
    colaboradores: Colaborador[];

    // timestamps/paranoid (si el backend los envía)
    createdAt: string;
    updatedAt: string;
    deletedAt?: string | null;

    // opcional si el backend lo envía en /:uuid
    contenidoPizarra?: unknown;
}

export type CrearProyectoInput = {
    nombre: string;
    descripcion: string;
};

export type ActualizarProyectoInput = {
    nombre: string;
    descripcion: string;
};

export interface UsuarioEncontrado {
    id: number;
    nombre: string;
    correo: string;
    fotoPerfil: string;
}

/* =========== Shapes de respuestas =========== */
type ListarProyectosResp = { proyectos: Proyecto[] };
type CrearProyectoResp = { proyecto: Proyecto; mensaje?: string };
type ObtenerProyectoDetalleResp = { proyecto: ProyectoDetalle };
type BuscarUsuarioResp = { usuarios: UsuarioEncontrado[]; mensaje?: string };
type InvitacionResp = { mensaje: string; enlace?: string; invitado?: string };
type EliminarColaboradorResp = {
    mensaje: string;
    proyecto: { uuid: string; nombre: string };
    colaboradorEliminado: number;
};

/* =========== API =========== */
const PATH = "/api/proyectos";

/** Cargar todos los proyectos del usuario autenticado */
export async function listarProyectos(): Promise<Proyecto[]> {
    const data = await apiFetch<ListarProyectosResp>(PATH, { method: "GET" });
    return data.proyectos || [];
}

/** Crear un nuevo proyecto */
export async function crearProyecto(input: CrearProyectoInput): Promise<Proyecto> {
    const data = await apiFetch<CrearProyectoResp>(PATH, {
        method: "POST",
        body: JSON.stringify(input),
    });
    return data.proyecto;
}

/** Obtener un proyecto por UUID (detalle con colaboradores) */
export async function obtenerProyectoDetalle(uuid: string): Promise<ProyectoDetalle> {
    const data = await apiFetch<ObtenerProyectoDetalleResp>(`${PATH}/${uuid}`, { method: "GET" });
    return data.proyecto;
}

/** (Compat) Obtener un proyecto por UUID (si en otro punto esperas el objeto plano) */
export async function obtenerProyecto(uuid: string): Promise<ProyectoDetalle> {
    return obtenerProyectoDetalle(uuid);
}

/** Actualizar un proyecto (nombre/descripcion) */
export async function actualizarProyecto(
    uuid: string,
    input: ActualizarProyectoInput
): Promise<ProyectoDetalle> {
    const data = await apiFetch<ObtenerProyectoDetalleResp>(`${PATH}/${uuid}`, {
        method: "PUT",
        body: JSON.stringify(input),
    });
    return data.proyecto;
}

/** Eliminar un proyecto (solo el creador) */
export async function eliminarProyecto(uuid: string): Promise<{ ok: true }> {
    await apiFetch(`${PATH}/${uuid}`, { method: "DELETE" });
    return { ok: true };
}

/* =========== Colaboradores / Invitaciones =========== */

/** Buscar usuarios por nombre (excluyendo ya colaboradores) para invitar */
export async function buscarUsuarioParaInvitar(
    nombre: string,
    proyectoUuid: string
): Promise<UsuarioEncontrado[]> {
    const qNombre = encodeURIComponent(nombre);
    const qProyecto = encodeURIComponent(proyectoUuid);
    const data = await apiFetch<BuscarUsuarioResp>(
        `/api/usuarios/buscar-usuario?nombre=${qNombre}&proyectoUuid=${qProyecto}`,
        { method: "GET" }
    );
    return data.usuarios || [];
}

/** Enviar invitación a un usuario (por id) para colaborar en el proyecto */
export async function invitarColaborador(
    proyectoUuid: string,
    usuarioId: number
): Promise<InvitacionResp> {
    return apiFetch<InvitacionResp>(`${PATH}/${proyectoUuid}/invitar`, {
        method: "POST",
        body: JSON.stringify({ usuarioId }),
    });
}

/** Retirar/eliminar a un colaborador del proyecto (o auto-retirarse) */
export async function eliminarColaborador(
    proyectoUuid: string,
    usuarioId: number
): Promise<EliminarColaboradorResp> {
    return apiFetch<EliminarColaboradorResp>(`${PATH}/${proyectoUuid}/colaboradores`, {
        method: "DELETE",
        body: JSON.stringify({ usuarioId }),
    });
}

/* =========== Pizarra (UML / React Flow) =========== */

// Tipos mínimos de React Flow para no acoplar el servicio a la librería
export type RFNode = {
    id: string;
    type?: string;
    position: { x: number; y: number };
    data?: Record<string, unknown>;
    width?: number;
    height?: number;
};

export type RFEdge = {
    id: string;
    source: string;
    target: string;
    label?: string;
    data?: Record<string, unknown>;
};

export type Viewport = { x: number; y: number; zoom: number };
export type PizarraUI = { viewport?: Viewport; [k: string]: unknown };

export type PizarraMeta = {
    version?: number;
    savedAt?: string;
    savedBy?: number | null;
    [k: string]: unknown;
};

export type PizarraContenido = {
    uml?: {
        nodes: RFNode[];
        edges: RFEdge[];
        meta?: PizarraMeta;
    };
    ui?: PizarraUI;
    // para compatibilidad con formatos anteriores (ej. {objetos:[]})
    [k: string]: unknown;
};

export type ActualizarPizarraInput = {
    nodes: RFNode[];
    edges: RFEdge[];
    meta?: Record<string, unknown>;
    /** Versión que el cliente cree estar editando (optimistic concurrency) */
    version?: number;
    ui?: PizarraUI;
};

export type ActualizarPizarraResp = {
    mensaje: string;
    version: number;
    savedAt: string;
    bytes: number;
    // en caso de 409, el backend podría enviar además:
    // serverVersion?: number;
    // serverMeta?: PizarraMeta;
};

/** Guardar SOLO la pizarra (nodes/edges/meta/ui) */
export async function actualizarPizarra(
    uuid: string,
    input: ActualizarPizarraInput
): Promise<ActualizarPizarraResp> {
    return apiFetch<ActualizarPizarraResp>(`${PATH}/${uuid}/pizarra`, {
        method: "PUT",
        body: JSON.stringify(input),
    });
}

/** Helper: obtener solo la pizarra desde el detalle del proyecto */
export async function obtenerPizarra(uuid: string): Promise<PizarraContenido> {
    const detalle = await obtenerProyectoDetalle(uuid);
    // Devuelve estructura segura por si viene vacío o en formato legacy
    const contenido = (detalle.contenidoPizarra as PizarraContenido) ?? {};
    if (contenido.uml?.nodes && contenido.uml?.edges) return contenido;
    // Fallback a estructura UML vacía
    return {
        uml: {
            nodes: [],
            edges: [],
            meta: { version: 0 },
        },
        ui: { viewport: { x: 0, y: 0, zoom: 1 } },
    };
}
