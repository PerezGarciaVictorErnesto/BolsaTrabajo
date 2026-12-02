
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, dinero, qs } from '../lib/api';
import {
  Campo,
  Cargando,
  fecha,
  Select,
  useCatalogos,
} from '../components/ui';

type Item = {
  id_vacante: number;
  puesto: string;
  area: string;
  empresa: string | null;
  salario_min: number | null;
  salario_max: number | null;
  moneda: string;
  modalidad: string;
  ubicacion: string | null;
  fecha_limite: string;
  dias_restantes: number;
  tiempo_contratacion: string;
};

type Resp = {
  items: Item[];
  total: number;
  pagina: number;
  tamano: number;
};

const FILTROS = [
  'q',
  'modalidad',
  'nivel_estudios',
  'tiempo_contratacion',
  'area',
  'salario_min',
  'salario_max',
  'ubicacion',
  'experiencia',
  'idioma',
  'orden',
  'pagina',
];

export default function Buscar() {
  const [sp, setSp] = useSearchParams();
  const cat = useCatalogos();

  const [borrador, setBorrador] = useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        FILTROS.map((f) => [f, sp.get(f) ?? ''])
      )
  );

  const params = Object.fromEntries(
    FILTROS.map((f) => [f, sp.get(f) ?? ''])
  );

  const q = useQuery({
    queryKey: ['vacantes', params],
    queryFn: () =>
      api.get<Resp>('/api/vacantes' + qs(params)),
  });

  const set = (k: string) => (v: string) =>
    setBorrador((b) => ({ ...b, [k]: v }));

  const aplicar = (e: React.FormEvent) => {
    e.preventDefault();

    const n = new URLSearchParams();

    Object.entries({ ...borrador, pagina: '' }).forEach(
      ([k, v]) => v && n.set(k, v)
    );

    setSp(n);
  };

  const limpiar = () => {
    const inicial = Object.fromEntries(
      FILTROS.map((f) => [f, ''])
    );

    setBorrador(inicial);
    setSp(new URLSearchParams());
  };

  const pagina = Number(params.pagina || 1);

  const paginas = q.data
    ? Math.max(1, Math.ceil(q.data.total / q.data.tamano))
    : 1;

  const ir = (p: number) => {
    const n = new URLSearchParams(sp);
    n.set('pagina', String(p));
    setSp(n);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7 pb-10">

      {/* ENCABEZADO */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-blue-800 px-6 py-8 text-white shadow-lg sm:px-8">
        <div className="relative z-10">
          <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Oportunidades profesionales
          </span>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Encuentra tu próximo empleo
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
            Explora oportunidades laborales, encuentra puestos
            compatibles con tu perfil y da el siguiente paso
            en tu desarrollo profesional.
          </p>
        </div>

        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-32 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />
      </header>

      {/* CONTENIDO */}
      <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">

        {/* FILTROS */}
        <aside className="lg:sticky lg:top-5">
          <form
            onSubmit={aplicar}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Filtrar vacantes
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Personaliza tu búsqueda.
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-xl">
                  ⚙️
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5">

              <Campo etiqueta="Palabra clave">
                <input
                  className="campo w-full"
                  value={borrador.q}
                  onChange={(e) => set('q')(e.target.value)}
                  placeholder="Puesto, actividad, requisito..."
                />
              </Campo>

              <div className="border-t border-slate-100" />

              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Características del empleo
              </p>

              <Campo etiqueta="Área profesional">
                <Select
                  valor={borrador.area}
                  onChange={set('area')}
                  opciones={cat.data?.areas}
                  vacio="Todas las áreas"
                />
              </Campo>

              <Campo etiqueta="Modalidad">
                <Select
                  valor={borrador.modalidad}
                  onChange={set('modalidad')}
                  opciones={cat.data?.modalidades}
                  vacio="Todas las modalidades"
                />
              </Campo>

              <Campo etiqueta="Tiempo de contratación">
                <Select
                  valor={borrador.tiempo_contratacion}
                  onChange={set('tiempo_contratacion')}
                  opciones={cat.data?.tiempos_contratacion}
                  vacio="Todos"
                />
              </Campo>

              <div className="border-t border-slate-100" />

              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Perfil profesional
              </p>

              <Campo etiqueta="Nivel de estudios">
                <Select
                  valor={borrador.nivel_estudios}
                  onChange={set('nivel_estudios')}
                  opciones={cat.data?.niveles_estudios}
                  vacio="Cualquier nivel"
                />
              </Campo>

              <Campo etiqueta="Idioma requerido">
                <Select
                  valor={borrador.idioma}
                  onChange={set('idioma')}
                  opciones={cat.data?.idiomas}
                  vacio="Cualquier idioma"
                />
              </Campo>

              <Campo etiqueta="Experiencia (años)">
                <input
                  type="number"
                  min={0}
                  className="campo w-full"
                  placeholder="Ej. 2"
                  value={borrador.experiencia}
                  onChange={(e) => set('experiencia')(e.target.value)}
                />
              </Campo>

              <div className="border-t border-slate-100" />

              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Salario y ubicación
              </p>

              <div className="grid grid-cols-2 gap-3">
                <Campo etiqueta="Sueldo desde">
                  <input
                    type="number"
                    min={0}
                    className="campo w-full"
                    placeholder="Mínimo"
                    value={borrador.salario_min}
                    onChange={(e) => set('salario_min')(e.target.value)}
                  />
                </Campo>

                <Campo etiqueta="Sueldo hasta">
                  <input
                    type="number"
                    min={0}
                    className="campo w-full"
                    placeholder="Máximo"
                    value={borrador.salario_max}
                    onChange={(e) => set('salario_max')(e.target.value)}
                  />
                </Campo>
              </div>

              <Campo etiqueta="Ubicación o código postal">
                <input
                  className="campo w-full"
                  placeholder="Ciudad o C.P."
                  value={borrador.ubicacion}
                  onChange={(e) => set('ubicacion')(e.target.value)}
                />
              </Campo>

              <div className="border-t border-slate-100" />

              <Campo etiqueta="Ordenar resultados">
                <select
                  className="campo w-full"
                  value={borrador.orden}
                  onChange={(e) => set('orden')(e.target.value)}
                >
                  <option value="">Más recientes</option>
                  <option value="vencimiento">
                    Próximas a vencer
                  </option>
                </select>
              </Campo>

              <button className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md">
                <span className="mr-2">⌕</span>
                Buscar vacantes
              </button>

              <button
                type="button"
                onClick={limpiar}
                className="w-full rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                Limpiar filtros
              </button>
            </div>
          </form>
        </aside>

        {/* RESULTADOS */}
        <section className="min-w-0 space-y-5">

          {/* RESUMEN */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Vacantes disponibles
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {q.data
                  ? `${q.data.total} oportunidad(es) encontrada(s)`
                  : 'Buscando oportunidades...'}
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
              💼
            </div>
          </div>

          {/* CARGA */}
          {q.isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white">
              <Cargando />
            </div>
          ) : q.isError ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
              <div className="mb-3 text-3xl">⚠️</div>
              <p className="font-semibold text-red-800">
                No se pudieron cargar las vacantes.
              </p>
              <p className="mt-1 text-sm text-red-600">
                Intenta nuevamente en unos momentos.
              </p>
            </div>
          ) : (
            <>
              {/* LISTA */}
              <ul className="space-y-4">
                {q.data!.items.map((v) => (
                  <li
                    key={v.id_vacante}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                  >
                    <div className="p-5 sm:p-6">

                      {/* TITULO */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl">
                            💼
                          </div>

                          <div className="min-w-0">
                            <Link
                              to={`/vacantes/${v.id_vacante}`}
                              className="text-lg font-bold text-slate-800 transition group-hover:text-blue-700 hover:underline"
                            >
                              {v.puesto}
                            </Link>

                            <p className="mt-1 text-sm font-medium text-slate-500">
                              {v.empresa ?? 'Empresa confidencial'}
                            </p>
                          </div>
                        </div>

                        {v.dias_restantes <= 5 && (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              v.dias_restantes <= 0
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {v.dias_restantes <= 0
                              ? 'Fecha límite vencida'
                              : `Vence en ${v.dias_restantes} día(s)`}
                          </span>
                        )}
                      </div>

                      {/* DETALLES */}
                      <div className="mt-5 flex flex-wrap gap-2">
                        <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                          {v.area}
                        </span>

                        <span className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                          {v.modalidad}
                        </span>

                        <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                          {v.tiempo_contratacion}
                        </span>

                        {v.ubicacion && (
                          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                            📍 {v.ubicacion}
                          </span>
                        )}
                      </div>

                      {/* SALARIO Y FECHA */}
                      <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-end">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Salario ofrecido
                          </p>

                          <p className="mt-1 text-lg font-bold text-emerald-700">
                            {v.salario_min == null
                              ? 'Sueldo no publicado'
                              : `${dinero(v.salario_min, v.moneda)} – ${dinero(v.salario_max, v.moneda)}`}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Fecha límite: {fecha(v.fecha_limite)}
                          </p>
                        </div>

                        <Link
                          to={`/vacantes/${v.id_vacante}`}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                        >
                          Ver vacante
                          <span>→</span>
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* SIN RESULTADOS */}
              {q.data!.items.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
                  <div className="mb-4 text-5xl">🔎</div>

                  <h3 className="text-lg font-bold text-slate-800">
                    No encontramos vacantes
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                    No hay oportunidades que coincidan con los filtros
                    seleccionados. Intenta modificar tus criterios
                    de búsqueda.
                  </p>

                  <button
                    type="button"
                    onClick={limpiar}
                    className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    Limpiar filtros
                  </button>
                </div>
              )}

              {/* PAGINACIÓN */}
              {paginas > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-sm text-slate-500">
                    Página <strong className="text-slate-800">{pagina}</strong>{' '}
                    de <strong className="text-slate-800">{paginas}</strong>
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={pagina <= 1}
                      onClick={() => ir(pagina - 1)}
                    >
                      ← Anterior
                    </button>

                    <button
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={pagina >= paginas}
                      onClick={() => ir(pagina + 1)}
                    >
                      Siguiente →
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}