
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, dinero } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Aviso, Cargando, EstadoBadge, fecha, useAccion } from '../components/ui';

type Opcion = { id_opcion: number; texto: string };
type Pregunta = {
  id_pregunta: number;
  enunciado: string;
  id_tipo_pregunta: number;
  obligatoria: boolean;
  opciones: Opcion[];
};
type V = Record<string, any> & { preguntas: Pregunta[] };

export default function VacanteDetalle() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { usuario } = useAuth();

  const q = useQuery({
    queryKey: ['vacante', id],
    queryFn: () => api.get<V>(`/api/vacantes/${id}`),
    retry: false,
  });

  const [resp, setResp] = useState<
    Record<number, { ops: number[]; valor: string }>
  >({});

  const { error, ok, ocupado, ejecutar } = useAccion();

  if (q.isLoading) return <Cargando />;

  if (q.isError || !q.data) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <Aviso>Esta vacante ya no está disponible.</Aviso>
        <Link
          to="/vacantes"
          className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:underline"
        >
          ← Volver a las vacantes
        </Link>
      </div>
    );
  }

  const v = q.data;

  const r = (p: number) => resp[p] ?? { ops: [], valor: '' };

  const poner = (
    p: number,
    x: Partial<{ ops: number[]; valor: string }>
  ) =>
    setResp((a) => ({
      ...a,
      [p]: { ...r(p), ...x },
    }));

  const postular = () =>
    ejecutar(async () => {
      const respuestas = v.preguntas.map((p) => ({
        id_pregunta: p.id_pregunta,
        id_opciones: r(p.id_pregunta).ops,
        valor: r(p.id_pregunta).valor,
      }));

      await api.post(`/api/empleado/postulaciones/${id}`, { respuestas });
      await qc.invalidateQueries({ queryKey: ['vacante', id] });
    }, 'Tu postulación fue enviada con tu CV principal.');

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Navegación */}
      <Link
        to="/vacantes"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-700"
      >
        <span>←</span>
        Volver a las vacantes
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
        {/* Información de la vacante */}
        <main className="min-w-0 space-y-5">
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Encabezado */}
            <header className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-blue-800 p-6 text-white sm:p-8">
              <div className="relative z-10">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
                    {v.modalidad}
                  </span>
                  {v.area && (
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100">
                      {v.area}
                    </span>
                  )}
                </div>

                <h1 className="max-w-3xl text-2xl font-bold leading-tight sm:text-3xl">
                  {v.puesto}
                </h1>

                <p className="mt-3 text-sm font-medium text-blue-100 sm:text-base">
                  {v.empresa ?? 'Empresa confidencial'}
                </p>

                {v.ubicacion && (
                  <p className="mt-2 flex items-center gap-2 text-sm text-blue-100">
                    <span>📍</span>
                    {v.ubicacion}
                  </p>
                )}
              </div>

              <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
              <div className="pointer-events-none absolute -bottom-28 right-32 h-48 w-48 rounded-full border-[25px] border-white/5" />
            </header>

            {/* Datos principales */}
            <div className="grid gap-4 border-b border-slate-100 bg-slate-50/70 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <Dato
                icono="💰"
                titulo="Salario"
                valor={
                  v.salario_min == null
                    ? 'Sueldo no publicado'
                    : `${dinero(v.salario_min, v.moneda)} – ${dinero(v.salario_max, v.moneda)}`
                }
              />

              <Dato
                icono="📅"
                titulo="Fecha límite"
                valor={fecha(v.fecha_limite)}
              />

              <Dato
                icono="⏱️"
                titulo="Duración del proceso"
                valor={`${v.duracion_proceso_dias} día(s)`}
              />
            </div>

            <div className="space-y-7 p-5 sm:p-7">
              {/* Descripción */}
              <Bloque t="Descripción del puesto" x={v.descripcion_puesto} />
              <Bloque t="Actividades" x={v.actividades} />
              <Bloque t="Requisitos" x={v.requisitos} />

              {v.beneficios && (
                <Bloque t="Beneficios" x={v.beneficios} />
              )}

              {v.comisiones && (
                <Bloque t="Comisiones" x={v.comisiones} />
              )}

              {/* Condiciones laborales */}
              <section>
                <TituloSeccion titulo="Condiciones laborales" />

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <DatoClaro
                    titulo="Horario"
                    valor={`${v.hora_entrada?.slice(0, 5)} a ${v.hora_salida?.slice(0, 5)}`}
                  />
                  <DatoClaro
                    titulo="Días laborales"
                    valor={v.dias_laborales}
                  />
                  <DatoClaro
                    titulo="Tipo de contratación"
                    valor={v.tiempo_contratacion}
                  />
                  <DatoClaro
                    titulo="Estudios mínimos"
                    valor={v.nivel_estudios_min}
                  />
                  <DatoClaro
                    titulo="Experiencia mínima"
                    valor={`${v.experiencia_min_anios} año(s)`}
                  />
                </div>
              </section>

              {/* Habilidades */}
              {v.habilidades.length > 0 && (
                <section>
                  <TituloSeccion titulo="Habilidades requeridas" />

                  <div className="mt-3 flex flex-wrap gap-2">
                    {v.habilidades.map((h: any, i: number) => (
                      <span
                        key={i}
                        className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-800"
                      >
                        {h.nombre}
                        {h.nivel && (
                          <span className="ml-1 text-blue-600">
                            · {h.nivel}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Idiomas */}
              {v.idiomas.length > 0 && (
                <section>
                  <TituloSeccion titulo="Idiomas" />

                  <div className="mt-3 flex flex-wrap gap-2">
                    {v.idiomas.map((i: any, index: number) => (
                      <span
                        key={index}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                      >
                        {i.nombre}
                        <span className="ml-1 font-semibold text-slate-500">
                          · {i.nivel}
                        </span>
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Fases */}
              {v.fases.length > 0 && (
                <section>
                  <TituloSeccion titulo="Fases del proceso de selección" />

                  <div className="mt-4 space-y-4">
                    {v.fases.map((f: any) => (
                      <div key={f.orden} className="flex gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-800">
                          {f.orden}
                        </div>

                        <div className="min-w-0 flex-1 border-b border-slate-100 pb-4">
                          <h4 className="font-semibold text-slate-800">
                            {f.nombre}
                          </h4>
                          {f.descripcion && (
                            <p className="mt-1 text-sm leading-relaxed text-slate-600">
                              {f.descripcion}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Vacantes similares */}
              {v.similares.length > 0 && (
                <section>
                  <TituloSeccion titulo="Vacantes similares" />

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {v.similares.map((s: any) => (
                      <Link
                        key={s.id_vacante}
                        to={`/vacantes/${s.id_vacante}`}
                        className="group rounded-xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-blue-50/50"
                      >
                        <h4 className="font-semibold text-slate-800 transition group-hover:text-blue-700">
                          {s.puesto}
                        </h4>
                        <p className="mt-1 text-sm text-slate-500">
                          {s.empresa ?? 'Empresa confidencial'}
                        </p>
                        <span className="mt-3 inline-block text-xs font-bold text-blue-700">
                          Ver vacante →
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </article>
        </main>

        {/* Panel de postulación */}
        <aside className="space-y-4 lg:sticky lg:top-5">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">
              <h2 className="font-bold text-slate-800">
                Postulación
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Consulta tu estado o envía tu solicitud.
              </p>
            </div>

            <div className="space-y-4 p-5">
              {!usuario && (
                <>
                  <div className="text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl">
                      👤
                    </div>
                    <h3 className="font-bold text-slate-800">
                      ¿Te interesa esta vacante?
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Inicia sesión como empleado para enviar tu postulación.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-800"
                    onClick={() =>
                      nav('/login', {
                        state: { desde: `/vacantes/${id}` },
                      })
                    }
                  >
                    Iniciar sesión
                  </button>
                </>
              )}

              {usuario?.rol === 'EMPLEADOR' && (
                <Aviso tipo="info">
                  Las cuentas de empleador no se postulan a vacantes.
                </Aviso>
              )}

              {usuario?.rol === 'EMPLEADO' && v.mi_postulacion && (
                <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-xl">
                    ✓
                  </div>
                  <h3 className="font-bold text-green-900">
                    Ya te postulaste
                  </h3>
                  <p className="mt-1 text-sm text-green-800">
                    Tu solicitud ya fue registrada. Estado actual:
                  </p>
                  <div className="mt-3">
                    <EstadoBadge estado={v.mi_postulacion.estado} />
                  </div>
                </div>
              )}

              {usuario?.rol === 'EMPLEADO' && !v.mi_postulacion && (
                <>
                  <div className="rounded-xl bg-blue-50 p-4">
                    <h3 className="font-bold text-blue-900">
                      Envía tu postulación
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-blue-800">
                      Completa el cuestionario para participar en el proceso
                      de selección.
                    </p>
                  </div>

                  {!usuario.cuenta_verificada && (
                    <Aviso tipo="info">
                      Tu cuenta aún no está verificada; un administrador la
                      revisará para que puedas postularte.
                    </Aviso>
                  )}

                  {!usuario.tiene_cv_principal && (
                    <Aviso tipo="info">
                      Primero crea un CV y márcalo como principal en{' '}
                      <Link
                        className="font-semibold underline"
                        to="/empleado/cvs"
                      >
                        Mis CV
                      </Link>
                      .
                    </Aviso>
                  )}

                  {v.preguntas.length > 0 && (
                    <div className="border-b border-slate-100 pb-3">
                      <h3 className="font-bold text-slate-800">
                        Cuestionario
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Responde las siguientes preguntas.
                        <span className="text-red-600"> *</span> Obligatoria
                      </p>
                    </div>
                  )}

                  <div className="space-y-5">
                    {v.preguntas.map((p, index) => (
                      <div
                        key={p.id_pregunta}
                        className="space-y-3 rounded-xl border border-slate-200 p-4"
                      >
                        <div className="flex gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600">
                            {index + 1}
                          </span>

                          <span className="text-sm font-semibold leading-relaxed text-slate-800">
                            {p.enunciado}
                            {p.obligatoria && (
                              <span className="ml-1 text-red-500">*</span>
                            )}
                          </span>
                        </div>

                        {p.id_tipo_pregunta === 1 && (
                          <select
                            className="campo w-full"
                            value={r(p.id_pregunta).valor}
                            onChange={(e) =>
                              poner(p.id_pregunta, {
                                valor: e.target.value,
                              })
                            }
                          >
                            <option value="">Selecciona una opción</option>
                            <option>Sí</option>
                            <option>No</option>
                          </select>
                        )}

                        {p.id_tipo_pregunta === 2 &&
                          p.opciones.map((o) => (
                            <label
                              key={o.id_opcion}
                              className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-100 p-3 text-sm text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
                            >
                              <input
                                type="radio"
                                name={`p${p.id_pregunta}`}
                                className="h-4 w-4 accent-blue-700"
                                checked={
                                  r(p.id_pregunta).ops[0] === o.id_opcion
                                }
                                onChange={() =>
                                  poner(p.id_pregunta, {
                                    ops: [o.id_opcion],
                                  })
                                }
                              />
                              {o.texto}
                            </label>
                          ))}

                        {p.id_tipo_pregunta === 3 &&
                          p.opciones.map((o) => (
                            <label
                              key={o.id_opcion}
                              className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-100 p-3 text-sm text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
                            >
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded accent-blue-700"
                                checked={r(p.id_pregunta).ops.includes(
                                  o.id_opcion
                                )}
                                onChange={(e) =>
                                  poner(p.id_pregunta, {
                                    ops: e.target.checked
                                      ? [
                                          ...r(p.id_pregunta).ops,
                                          o.id_opcion,
                                        ]
                                      : r(p.id_pregunta).ops.filter(
                                          (x) => x !== o.id_opcion
                                        ),
                                  })
                                }
                              />
                              {o.texto}
                            </label>
                          ))}

                        {p.id_tipo_pregunta >= 4 && (
                          <input
                            className="campo w-full"
                            type={
                              p.id_tipo_pregunta === 4
                                ? 'number'
                                : p.id_tipo_pregunta === 5
                                  ? 'date'
                                  : 'text'
                            }
                            maxLength={500}
                            value={r(p.id_pregunta).valor}
                            onChange={(e) =>
                              poner(p.id_pregunta, {
                                valor: e.target.value,
                              })
                            }
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <p className="text-xs leading-relaxed text-amber-900">
                      <strong>Importante:</strong> Se enviará tu CV principal
                      como PDF. Después de postularte no podrás cambiarlo.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={ocupado}
                    onClick={postular}
                  >
                    {ocupado ? 'Enviando postulación...' : 'Postularme'}
                  </button>
                </>
              )}

              {error && <Aviso>{error}</Aviso>}
              {ok && <Aviso tipo="ok">{ok}</Aviso>}
            </div>
          </section>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs leading-relaxed text-slate-600">
              <strong className="text-slate-800">Consejo:</strong> Revisa los
              requisitos y asegúrate de que tu CV principal esté actualizado
              antes de postularte.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Bloque({ t, x }: { t: string; x: string }) {
  return (
    <section>
      <TituloSeccion titulo={t} />
      <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
        {x || 'No especificado.'}
      </p>
    </section>
  );
}

function TituloSeccion({ titulo }: { titulo: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-6 w-1 rounded-full bg-blue-700" />
      <h3 className="text-base font-bold text-slate-800">
        {titulo}
      </h3>
    </div>
  );
}

function Dato({
  icono,
  titulo,
  valor,
}: {
  icono: string;
  titulo: string;
  valor: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-lg">
        {icono}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{titulo}</p>
        <p className="mt-1 break-words text-sm font-bold text-slate-800">
          {valor || 'No especificado'}
        </p>
      </div>
    </div>
  );
}

function DatoClaro({
  titulo,
  valor,
}: {
  titulo: string;
  valor: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-medium text-slate-500">{titulo}</p>
      <p className="mt-1 text-sm font-semibold text-slate-800">
        {valor || 'No especificado'}
      </p>
    </div>
  );
}
