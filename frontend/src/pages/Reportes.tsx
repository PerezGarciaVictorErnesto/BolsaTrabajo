
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { abrirBlob, api, qs } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Aviso, Cargando, useAccion } from '../components/ui';

const POR_ROL: Record<string, [string, string][]> = {
  EMPLEADOR: [
    ['REP-001', 'Vacantes'],
    ['REP-002', 'Postulaciones por vacante'],
    ['REP-003', 'Candidatos en proceso'],
  ],
  EMPLEADO: [['REP-004', 'Mis postulaciones']],
  ADMIN: [
    ['REP-005', 'Empleadores pendientes'],
    ['REP-006', 'Actividad general'],
  ],
};

const BASE: Record<string, string> = {
  EMPLEADO: '/api/empleado/reportes',
  EMPLEADOR: '/api/empleador/reportes',
  ADMIN: '/api/admin/reportes',
};

export default function Reportes() {
  const { usuario } = useAuth();
  const rol = usuario!.rol;

  const [cod, setCod] = useState(POR_ROL[rol][0][0]);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  const url = `${BASE[rol]}/${cod}`;
  const params = cod === 'REP-006' ? { desde, hasta } : {};

  const q = useQuery({
    queryKey: ['rep', cod, desde, hasta],
    queryFn: () =>
      api.get<{
        titulo: string;
        filas: Record<string, unknown>[];
      }>(url + qs(params)),
  });

  const { error, ejecutar, ocupado } = useAccion();

  const cols = q.data?.filas[0]
    ? Object.keys(q.data.filas[0])
    : [];

  const reporteActual = POR_ROL[rol].find(([c]) => c === cod)?.[1];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Encabezado */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-3xl">
              📊
            </div>

            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Reportes
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                Consulta, analiza y exporta información de la plataforma.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start rounded-full border border-white/20 bg-white/10 px-4 py-2 sm:self-center">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            <span className="text-xs font-semibold tracking-wide text-white">
              {rol}
            </span>
          </div>
        </div>

        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border-[30px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-24 right-32 h-48 w-48 rounded-full border-[25px] border-white/5" />
      </header>

      {/* Selector y filtros */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-800">
            Configuración del reporte
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Selecciona el informe que deseas consultar.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                Tipo de reporte
              </span>

              <select
                className="campo w-full"
                value={cod}
                onChange={(e) => setCod(e.target.value)}
              >
                {POR_ROL[rol].map(([c, t]) => (
                  <option key={c} value={c}>
                    {c} · {t}
                  </option>
                ))}
              </select>
            </label>

            {cod === 'REP-006' && (
              <>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Fecha inicial
                  </span>
                  <input
                    type="date"
                    className="campo w-full"
                    value={desde}
                    onChange={(e) => setDesde(e.target.value)}
                    aria-label="Desde"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Fecha final
                  </span>
                  <input
                    type="date"
                    className="campo w-full"
                    value={hasta}
                    onChange={(e) => setHasta(e.target.value)}
                    aria-label="Hasta"
                  />
                </label>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={ocupado}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() =>
              ejecutar(async () =>
                abrirBlob(
                  await api.get<Blob>(
                    url + qs({ ...params, formato: 'pdf' })
                  ),
                  `${cod}.pdf`
                )
              )
            }
          >
            <span>📄</span>
            {ocupado ? 'Generando PDF...' : 'Exportar PDF'}
          </button>
        </div>

        {cod === 'REP-006' && (
          <p className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800">
            <strong>Actividad general:</strong> utiliza el rango de fechas
            para consultar la actividad registrada durante un periodo.
          </p>
        )}
      </section>

      {/* Mensaje de error */}
      {error && <Aviso>{error}</Aviso>}

      {/* Resultados */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-800">
                {q.data?.titulo || reporteActual}
              </h2>

              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
                {cod}
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Resultados del reporte seleccionado.
            </p>
          </div>

          {!q.isLoading && q.data && (
            <div className="rounded-lg bg-slate-100 px-4 py-2 text-center">
              <p className="text-xs text-slate-500">Registros</p>
              <p className="text-lg font-bold text-slate-800">
                {q.data.filas.length}
              </p>
            </div>
          )}
        </div>

        {q.isLoading ? (
          <Cargando />
        ) : (
          <>
            {q.data?.filas.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <div className="mb-3 text-4xl">📭</div>
                <h3 className="font-semibold text-slate-800">
                  Sin resultados
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  No se encontraron registros para este reporte.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                    <tr>
                      {cols.map((c) => (
                        <th
                          key={c}
                          className="whitespace-nowrap px-4 py-4 font-bold"
                        >
                          {c.replaceAll('_', ' ')}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {q.data?.filas.map((f, i) => (
                      <tr
                        key={i}
                        className="border-b border-slate-100 transition hover:bg-blue-50/50"
                      >
                        {cols.map((c) => (
                          <td
                            key={c}
                            className="max-w-xs px-4 py-3 text-slate-700"
                          >
                            <span className="block min-w-max">
                              {String(f[c] ?? '—')}
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">
          <p className="text-xs text-slate-500">
            Los datos mostrados corresponden al reporte seleccionado.
          </p>
        </div>
      </section>
    </div>
  );
}
