import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError, type Catalogos } from '../lib/api';

export const useCatalogos = () =>
  useQuery({ queryKey: ['catalogos'], queryFn: () => api.get<Catalogos>('/api/catalogos'), staleTime: 3600_000 });

export function Aviso({ tipo = 'error', children }: { tipo?: 'error' | 'ok' | 'info'; children: ReactNode }) {
  const c = tipo === 'error' ? 'border-red-300 bg-red-50 text-red-800' : tipo === 'ok' ? 'border-green-300 bg-green-50 text-green-800' : 'border-blue-300 bg-blue-50 text-blue-800';
  return <div role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-md border px-3 py-2 text-sm ${c}`}>{children}</div>;
}

export const mensajeError = (e: unknown) => (e instanceof ApiError ? e.message : 'No se pudo completar la acción.');

export function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return <label className="block"><span className="etiqueta">{etiqueta}</span>{children}</label>;
}

export function Select({ valor, onChange, opciones, vacio, ...r }: {
  valor: string | number | null | undefined; onChange: (v: string) => void; opciones: { id: number; nombre: string }[] | undefined; vacio?: string;
} & Record<string, unknown>) {
  return (
    <select className="campo" value={valor ?? ''} onChange={(e) => onChange(e.target.value)} {...r}>
      {vacio !== undefined && <option value="">{vacio}</option>}
      {opciones?.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
    </select>
  );
}

export function Cargando() { return <p className="p-6 text-sm text-slate-500">Cargando…</p>; }

export function useAccion() {
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const ejecutar = async (fn: () => Promise<unknown>, mensajeOk = '') => {
    setError(''); setOk(''); setOcupado(true);
    try { await fn(); setOk(mensajeOk); return true; }
    catch (e) { setError(mensajeError(e)); return false; }
    finally { setOcupado(false); }
  };
  return { error, ok, ocupado, ejecutar };
}

export const fecha = (s?: string | null) => (s ? s.slice(0, 10) : '—');

export const EstadoBadge = ({ estado }: { estado: string }) => {
  const c: Record<string, string> = {
    Postulado: 'bg-slate-100 text-slate-700', 'En proceso': 'bg-blue-100 text-blue-800', Rechazado: 'bg-red-100 text-red-800',
    'Dado de baja': 'bg-amber-100 text-amber-800', Contratado: 'bg-green-100 text-green-800',
    Activa: 'bg-green-100 text-green-800', Vencida: 'bg-amber-100 text-amber-800', Finalizada: 'bg-slate-200 text-slate-700',
    Pendiente: 'bg-amber-100 text-amber-800', Aprobado: 'bg-green-100 text-green-800',
  };
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c[estado] ?? 'bg-slate-100'}`}>{estado}</span>;
};
