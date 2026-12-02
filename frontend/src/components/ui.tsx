
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError, type Catalogos } from '../lib/api';

export const useCatalogos = () =>
  useQuery({
    queryKey: ['catalogos'],
    queryFn: () => api.get<Catalogos>('/api/catalogos'),
    staleTime: 3600_000,
  });

export function Aviso({
  tipo = 'error',
  children,
}: {
  tipo?: 'error' | 'ok' | 'info';
  children: ReactNode;
}) {
  const estilos = {
    error: 'border-red-200 bg-red-50 text-red-700',
    ok: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    info: 'border-sky-200 bg-sky-50 text-sky-700',
  };

  const iconos = {
    error: '⚠',
    ok: '✓',
    info: 'ⓘ',
  };

  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${estilos[tipo]}`}
    >
      <span className="text-base">{iconos[tipo]}</span>
      <div>{children}</div>
    </div>
  );
}

export const mensajeError = (e: unknown) =>
  e instanceof ApiError
    ? e.message
    : 'No se pudo completar la acción.';

export function Campo({
  etiqueta,
  children,
}: {
  etiqueta: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="block text-sm font-semibold text-slate-700">
        {etiqueta}
      </span>
      {children}
    </label>
  );
}

export function Select({
  valor,
  onChange,
  opciones,
  vacio,
  ...r
}: {
  valor: string | number | null | undefined;
  onChange: (v: string) => void;
  opciones: { id: number; nombre: string }[] | undefined;
  vacio?: string;
} & Record<string, unknown>) {
  return (
    <select
      className="campo w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
      value={valor ?? ''}
      onChange={(e) => onChange(e.target.value)}
      {...r}
    >
      {vacio !== undefined && (
        <option value="">{vacio}</option>
      )}

      {opciones?.map((o) => (
        <option key={o.id} value={o.id}>
          {o.nombre}
        </option>
      ))}
    </select>
  );
}

export function Cargando() {
  return (
    <div className="flex items-center justify-center gap-3 p-8 text-sm font-medium text-slate-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
      Cargando información...
    </div>
  );
}

export function useAccion() {
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const ejecutar = async (fn: () => Promise<unknown>, mensajeOk = '') => {
    setError('');
    setOk('');
    setOcupado(true);

    try {
      await fn();
      setOk(mensajeOk);
      return true;
    } catch (e) {
      setError(mensajeError(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };

  return { error, ok, ocupado, ejecutar };
}

export const fecha = (s?: string | null) =>
  s ? s.slice(0, 10) : '—';

export const EstadoBadge = ({ estado }: { estado: string }) => {
  const estilos: Record<string, string> = {
    Postulado: 'bg-slate-100 text-slate-700 ring-slate-200',
    'En proceso': 'bg-blue-50 text-blue-700 ring-blue-200',
    Rechazado: 'bg-red-50 text-red-700 ring-red-200',
    'Dado de baja': 'bg-amber-50 text-amber-700 ring-amber-200',
    Contratado: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    Activa: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    Vencida: 'bg-amber-50 text-amber-700 ring-amber-200',
    Finalizada: 'bg-slate-100 text-slate-700 ring-slate-200',
    Pendiente: 'bg-amber-50 text-amber-700 ring-amber-200',
    Aprobado: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
        estilos[estado] ?? 'bg-slate-100 text-slate-700 ring-slate-200'
      }`}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
      {estado}
    </span>
  );
};
