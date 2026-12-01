import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, dinero, qs } from '../lib/api';
import { Campo, Cargando, fecha, Select, useCatalogos } from '../components/ui';

type Item = {
  id_vacante: number; puesto: string; area: string; empresa: string | null; salario_min: number | null; salario_max: number | null;
  moneda: string; modalidad: string; ubicacion: string | null; fecha_limite: string; dias_restantes: number; tiempo_contratacion: string;
};
type Resp = { items: Item[]; total: number; pagina: number; tamano: number };

const FILTROS = ['q', 'modalidad', 'nivel_estudios', 'tiempo_contratacion', 'area', 'salario_min', 'salario_max', 'ubicacion', 'experiencia', 'idioma', 'orden', 'pagina'];

export default function Buscar() {
  const [sp, setSp] = useSearchParams();
  const cat = useCatalogos();
  const [borrador, setBorrador] = useState<Record<string, string>>(() => Object.fromEntries(FILTROS.map((f) => [f, sp.get(f) ?? ''])));
  const params = Object.fromEntries(FILTROS.map((f) => [f, sp.get(f) ?? '']));
  const q = useQuery({ queryKey: ['vacantes', params], queryFn: () => api.get<Resp>('/api/vacantes' + qs(params)) });
  const set = (k: string) => (v: string) => setBorrador((b) => ({ ...b, [k]: v }));
  const aplicar = (e: React.FormEvent) => {
    e.preventDefault();
    const n = new URLSearchParams();
    Object.entries({ ...borrador, pagina: '' }).forEach(([k, v]) => v && n.set(k, v));
    setSp(n);
  };
  const pagina = Number(params.pagina || 1);
  const paginas = q.data ? Math.max(1, Math.ceil(q.data.total / q.data.tamano)) : 1;
  const ir = (p: number) => { const n = new URLSearchParams(sp); n.set('pagina', String(p)); setSp(n); };

  return (
    <div className="grid gap-6 md:grid-cols-[280px_1fr]">
      <form onSubmit={aplicar} className="tarjeta space-y-3 self-start">
        <h2 className="font-semibold">Buscar vacantes</h2>
        <Campo etiqueta="Palabra clave"><input className="campo" value={borrador.q} onChange={(e) => set('q')(e.target.value)} placeholder="Puesto, actividad, requisito…" /></Campo>
        <Campo etiqueta="Área"><Select valor={borrador.area} onChange={set('area')} opciones={cat.data?.areas} vacio="Todas" /></Campo>
        <Campo etiqueta="Modalidad"><Select valor={borrador.modalidad} onChange={set('modalidad')} opciones={cat.data?.modalidades} vacio="Todas" /></Campo>
        <Campo etiqueta="Tiempo de contratación"><Select valor={borrador.tiempo_contratacion} onChange={set('tiempo_contratacion')} opciones={cat.data?.tiempos_contratacion} vacio="Todos" /></Campo>
        <Campo etiqueta="Mi nivel de estudios"><Select valor={borrador.nivel_estudios} onChange={set('nivel_estudios')} opciones={cat.data?.niveles_estudios} vacio="Cualquiera" /></Campo>
        <Campo etiqueta="Idioma requerido"><Select valor={borrador.idioma} onChange={set('idioma')} opciones={cat.data?.idiomas} vacio="Cualquiera" /></Campo>
        <div className="grid grid-cols-2 gap-2">
          <Campo etiqueta="Sueldo desde"><input type="number" min={0} className="campo" value={borrador.salario_min} onChange={(e) => set('salario_min')(e.target.value)} /></Campo>
          <Campo etiqueta="Sueldo hasta"><input type="number" min={0} className="campo" value={borrador.salario_max} onChange={(e) => set('salario_max')(e.target.value)} /></Campo>
        </div>
        <Campo etiqueta="Ubicación o C.P."><input className="campo" value={borrador.ubicacion} onChange={(e) => set('ubicacion')(e.target.value)} /></Campo>
        <Campo etiqueta="Mi experiencia (años)"><input type="number" min={0} className="campo" value={borrador.experiencia} onChange={(e) => set('experiencia')(e.target.value)} /></Campo>
        <Campo etiqueta="Ordenar por">
          <select className="campo" value={borrador.orden} onChange={(e) => set('orden')(e.target.value)}>
            <option value="">Más recientes</option><option value="vencimiento">Próximas a vencer</option>
          </select>
        </Campo>
        <button className="btn w-full">Buscar</button>
      </form>

      <section>
        {q.isLoading ? <Cargando /> : q.isError ? <p className="text-red-700">No se pudieron cargar las vacantes.</p> : (
          <>
            <p className="mb-3 text-sm text-slate-600">{q.data!.total} vacante(s) encontrada(s)</p>
            <ul className="space-y-3">
              {q.data!.items.map((v) => (
                <li key={v.id_vacante} className="tarjeta">
                  <Link to={`/vacantes/${v.id_vacante}`} className="text-lg font-semibold text-marca hover:underline">{v.puesto}</Link>
                  <p className="text-sm text-slate-600">{v.empresa ?? 'Empresa confidencial'} · {v.area} · {v.modalidad}{v.ubicacion ? ` · ${v.ubicacion}` : ''}</p>
                  <p className="mt-1 text-sm">{v.salario_min == null ? 'Sueldo no publicado' : `${dinero(v.salario_min, v.moneda)} – ${dinero(v.salario_max, v.moneda)}`} · {v.tiempo_contratacion}</p>
                  <p className="mt-1 text-xs text-slate-500">Vence el {fecha(v.fecha_limite)}{v.dias_restantes <= 5 ? ` (${v.dias_restantes} día(s))` : ''}</p>
                </li>
              ))}
            </ul>
            {q.data!.items.length === 0 && <p className="tarjeta text-sm">No encontramos vacantes con esos filtros.</p>}
            {paginas > 1 && (
              <div className="mt-4 flex items-center gap-3">
                <button className="btn-sec" disabled={pagina <= 1} onClick={() => ir(pagina - 1)}>Anterior</button>
                <span className="text-sm">Página {pagina} de {paginas}</span>
                <button className="btn-sec" disabled={pagina >= paginas} onClick={() => ir(pagina + 1)}>Siguiente</button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
