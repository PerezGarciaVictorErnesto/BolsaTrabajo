
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import {
  Aviso,
  Cargando,
  EstadoBadge,
  fecha,
  useAccion,
  useCatalogos,
} from '../components/ui';

export function AdminPanel() {
  const qc = useQueryClient();
  const cat = useCatalogos();

  const res = useQuery({
    queryKey: ['adm-res'],
    queryFn: () => api.get<Record<string, number>>('/api/admin/resumen'),
  });

  const emp = useQuery({
    queryKey: ['adm-empr'],
    queryFn: () => api.get<any[]>('/api/admin/empleadores?estado=1'),
  });

  const pend = useQuery({
    queryKey: ['adm-empl'],
    queryFn: () => api.get<any[]>('/api/admin/empleados?verificados=false'),
  });

  const { error, ok, ejecutar } = useAccion();

  const [motivo, setMotivo] = useState<Record<number, string>>({});
  const [hab, setHab] = useState({
    nombre: '',
    id_tipo_habilidad: '2',
  });

  const recargar = () => qc.invalidateQueries();

  if (res.isLoading) return <Cargando />;

  const iconos: Record<string, string> = {
    empleadores: '🏢',
    empleados: '👥',
    vacantes: '💼',
    postulaciones: '📄',
    usuarios: '👤',
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-10">

      {/* ENCABEZADO */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-blue-800 px-6 py-8 text-white shadow-lg sm:px-8">
        <div className="relative z-10">
          <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Panel de control
          </span>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Administración
          </h1>

          <p className="mt-2 max-w-xl text-sm text-blue-100 sm:text-base">
            Gestiona usuarios, valida empleadores y administra el catálogo
            de habilidades de la plataforma.
          </p>
        </div>

        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-32 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />
      </header>

      {/* NOTIFICACIONES */}
      {error && <Aviso>{error}</Aviso>}
      {ok && <Aviso tipo="ok">{ok}</Aviso>}

      {/* ESTADÍSTICAS */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Resumen general
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Indicadores actuales de la plataforma.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Object.entries(res.data ?? {}).map(([k, v]) => (
            <div
              key={k}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-md"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-2xl">
                  {iconos[k.toLowerCase()] ?? '📊'}
                </span>
                <span className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-600">
                  Total
                </span>
              </div>

              <p className="text-3xl font-bold tracking-tight text-slate-900">
                {v}
              </p>

              <p className="mt-1 text-sm font-medium capitalize text-slate-500">
                {k.replaceAll('_', ' ')}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* EMPLEADORES */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Validación de empleadores
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Revisa y autoriza los registros de empresas.
            </p>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
            {emp.data?.length ?? 0} pendientes
          </span>
        </div>

        {emp.data?.map((e) => (
          <article
            key={e.id_empleador}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    {e.nombre_comercial}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {e.razon_social}
                  </p>
                </div>

                <EstadoBadge estado={e.estado} />
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['RFC', e.rfc],
                  ['País', e.pais],
                  ['Régimen fiscal', e.regimen_fiscal],
                  ['Representante', e.nombre],
                  ['Correo electrónico', e.correo],
                  ['Teléfono', e.telefono],
                  ['Código postal', e.codigo_postal],
                  ['Fecha de registro', fecha(e.creado_en)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {label}
                    </p>
                    <p className="mt-1 break-words text-sm font-medium text-slate-700">
                      {value || '—'}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="mb-3 text-sm font-semibold text-slate-700">
                  Acciones de validación
                </p>

                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <button
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() =>
                      ejecutar(async () => {
                        await api.post(
                          `/api/admin/empleadores/${e.id_empleador}/validacion`,
                          { aprobar: true }
                        );
                        await recargar();
                      }, 'Empleador aprobado.')
                    }
                  >
                    <span>✓</span>
                    Aprobar empleador
                  </button>

                  <input
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-red-400 focus:ring-4 focus:ring-red-500/10"
                    placeholder="Escribe el motivo del rechazo..."
                    value={motivo[e.id_empleador] ?? ''}
                    onChange={(ev) =>
                      setMotivo({
                        ...motivo,
                        [e.id_empleador]: ev.target.value,
                      })
                    }
                  />

                  <button
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={!motivo[e.id_empleador]?.trim()}
                    onClick={() =>
                      ejecutar(async () => {
                        await api.post(
                          `/api/admin/empleadores/${e.id_empleador}/validacion`,
                          {
                            aprobar: false,
                            motivo_rechazo: motivo[e.id_empleador],
                          }
                        );
                        await recargar();
                      }, 'Empleador rechazado.')
                    }
                  >
                    Rechazar
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}

        {emp.data?.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
            <div className="mb-3 text-3xl">🏢</div>
            <p className="font-semibold text-slate-700">
              No hay empleadores pendientes
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Los nuevos registros aparecerán aquí para su validación.
            </p>
          </div>
        )}
      </section>

      {/* EMPLEADOS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Verificación de empleados
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Confirma las cuentas de los usuarios registrados.
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
            {pend.data?.length ?? 0} por verificar
          </span>
        </div>

        {pend.data?.map((e) => (
          <article
            key={e.id_empleado}
            className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-700">
              👤
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-slate-800">
                {e.nombre} {e.apellido}
              </h3>

              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                <span>✉ {e.correo}</span>
                <span>☎ {e.telefono}</span>
                <span>Registro: {fecha(e.creado_en)}</span>
              </div>
            </div>

            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              onClick={() =>
                ejecutar(async () => {
                  await api.post(
                    `/api/admin/empleados/${e.id_empleado}/verificar`
                  );
                  await recargar();
                }, 'Cuenta verificada.')
              }
            >
              ✓ Verificar cuenta
            </button>
          </article>
        ))}

        {pend.data?.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
            <div className="mb-3 text-3xl">👥</div>
            <p className="font-semibold text-slate-700">
              No hay cuentas pendientes
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Todas las cuentas están verificadas.
            </p>
          </div>
        )}
      </section>

      {/* CATÁLOGO DE HABILIDADES */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-xl">
              ⚙️
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Catálogo de habilidades
              </h2>
              <p className="text-sm text-slate-500">
                Agrega nuevas habilidades disponibles en la plataforma.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Nombre de la habilidad
              </label>
              <input
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                placeholder="Ej. Desarrollo web, liderazgo..."
                maxLength={100}
                value={hab.nombre}
                onChange={(e) =>
                  setHab({ ...hab, nombre: e.target.value })
                }
              />
            </div>

            <div className="w-full sm:w-56">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Tipo de habilidad
              </label>
              <select
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                value={hab.id_tipo_habilidad}
                onChange={(e) =>
                  setHab({
                    ...hab,
                    id_tipo_habilidad: e.target.value,
                  })
                }
              >
                {cat.data?.tipos_habilidad?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </div>

            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!hab.nombre.trim()}
              onClick={() =>
                ejecutar(async () => {
                  await api.post('/api/admin/habilidades', {
                    nombre: hab.nombre,
                    id_tipo_habilidad: Number(hab.id_tipo_habilidad),
                  });

                  setHab({ ...hab, nombre: '' });
                  await recargar();
                }, 'Habilidad agregada.')
              }
            >
              <span className="text-lg">+</span>
              Agregar habilidad
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
