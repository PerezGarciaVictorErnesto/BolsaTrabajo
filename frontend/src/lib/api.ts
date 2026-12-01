export class ApiError extends Error {
  constructor(public status: number, public codigo: string, mensaje: string, public detalle?: unknown) {
    super(mensaje);
  }
}

async function request<T>(method: string, url: string, body?: unknown, form?: FormData): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: form || body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  if (res.status === 204) return undefined as T;
  const tipo = res.headers.get('content-type') ?? '';
  if (!res.ok) {
    let d: { codigo?: string; mensaje?: string; detalle?: unknown } = {};
    try { d = await res.json(); } catch { /* sin cuerpo */ }
    throw new ApiError(res.status, d.codigo ?? 'ERROR', d.mensaje ?? 'Ocurrió un error. Intenta de nuevo.', d.detalle);
  }
  return (tipo.includes('application/json') ? res.json() : res.blob()) as Promise<T>;
}

export const api = {
  get: <T,>(url: string) => request<T>('GET', url),
  post: <T,>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  put: <T,>(url: string, body: unknown) => request<T>('PUT', url, body),
  del: <T,>(url: string) => request<T>('DELETE', url),
  upload: <T,>(url: string, archivo: File) => {
    const f = new FormData();
    f.append('archivo', archivo);
    return request<T>('POST', url, undefined, f);
  },
};

export function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, String(v)); });
  const s = p.toString();
  return s ? `?${s}` : '';
}

export function abrirBlob(blob: Blob, nombre?: string) {
  const url = URL.createObjectURL(blob);
  if (nombre) {
    const a = document.createElement('a');
    a.href = url; a.download = nombre; a.click();
  } else {
    window.open(url, '_blank');
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export const dinero = (n: number | null | undefined, moneda = 'MXN') =>
  n == null ? '—' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: moneda, maximumFractionDigits: 0 }).format(n);

export type Cat = { id: number; nombre: string };
export type Catalogos = Record<string, Cat[]>;
export type Usuario = {
  id_usuario: number; correo: string; rol: 'EMPLEADO' | 'EMPLEADOR' | 'ADMIN'; nombre?: string;
  debe_cambiar_contrasena: boolean; cuenta_verificada?: boolean; tiene_cv_principal?: boolean;
  estado_validacion?: string; motivo_rechazo?: string; empresa?: string;
};
