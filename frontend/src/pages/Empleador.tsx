
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { abrirBlob, api } from '../lib/api';
import { useAuth } from '../lib/auth';
import {
  Aviso,
  Campo,
  Cargando,
  EstadoBadge,
  fecha,
  Select,
  useAccion,
  useCatalogos,
} from '../components/ui';

export function MisVacantes() {
  const qc = useQueryClient();
  const { usuario } = useAuth();

  const q = useQuery({
    queryKey: ['mis-vac'],
    queryFn: () => api.get<any[]>('/api/empleador/vacantes'),
  });

  const { error, ejecutar } = useAccion();

  if (q.isLoading) return <Cargando />;

  const aprobado = usuario?.estado_validacion === 'Aprobado';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
            💼
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Mis vacantes</h1>
            <p className="mt-1 text-sm text-blue-100">
              Administra tus publicaciones y consulta a los candidatos.
            </p>
          </div>
        </div>

        {aprobado && (
          <Link
            className="inline-flex items-center justify-center rounded-lg bg-white px-5 py-3 text-sm font-bold text-blue-900 shadow-sm transition hover:bg-blue-50"
            to="/empleador/vacantes/nueva"
          >
            + Publicar vacante
          </Link>
        )}
      </header>

      {usuario?.estado_validacion === 'Pendiente' && (
        <Aviso tipo="info">
          Un administrador está validando tu cuenta. Podrás publicar vacantes cuando sea aprobada.
        </Aviso>
      )}

      {usuario?.estado_validacion === 'Rechazado' && (
        <Aviso>
          Tu cuenta fue rechazada. Motivo: {usuario.motivo_rechazo}
        </Aviso>
      )}

      {error && <Aviso>{error}</Aviso>}

      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-800">Publicaciones registradas</h2>
          <p className="text-sm text-slate-500">
            {q.data?.length ?? 0} vacante(s) en total
          </p>
        </div>

        {q.data?.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-5 py-12 text-center">
            <div className="mb-3 text-4xl">📋</div>
            <h3 className="font-semibold text-slate-800">Aún no tienes vacantes</h3>
            <p className="mt-1 text-sm text-slate-500">
              Cuando publiques una vacante, aparecerá aquí.
            </p>
            {aprobado && (
              <Link
                to="/empleador/vacantes/nueva"
                className="mt-4 inline-flex rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Publicar mi primera vacante
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {q.data?.map((v) => (
              <article
                key={v.id_vacante}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-2xl">
                    📄
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="break-words font-bold text-slate-800">
                      {v.puesto}
                    </h3>
                    <div className="mt-2">
                      <EstadoBadge estado={v.estado} />
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                  <DatoVacante etiqueta="Publicada" valor={fecha(v.fecha_publicacion)} />
                  <DatoVacante etiqueta="Fecha límite" valor={fecha(v.fecha_limite)} />
                  <DatoVacante etiqueta="Postulaciones" valor={v.total_postulaciones} />
                  <DatoVacante etiqueta="Nuevas" valor={v.nuevas} />
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <Link
                    className="flex-1 rounded-lg bg-blue-700 px-3 py-2 text-center text-sm font-semibold text-white transition hover:bg-blue-800"
                    to={`/empleador/vacantes/${v.id_vacante}/candidatos`}
                  >
                    Ver candidatos
                  </Link>

                  {v.id_estado_vacante === 1 && (
                    <Link
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                      to={`/empleador/vacantes/${v.id_vacante}/editar`}
                    >
                      Editar
                    </Link>
                  )}

                  {v.id_estado_vacante !== 3 && (
                    <button
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
                      onClick={() => {
                        if (confirm('¿Finalizar la vacante? No podrá reactivarse.')) {
                          ejecutar(async () => {
                            await api.post(
                              `/api/empleador/vacantes/${v.id_vacante}/finalizar`
                            );
                            await qc.invalidateQueries({ queryKey: ['mis-vac'] });
                          });
                        }
                      }}
                    >
                      Finalizar
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function DatoVacante({ etiqueta, valor }: { etiqueta: string; valor: ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{etiqueta}</p>
      <p className="mt-0.5 text-sm font-semibold text-slate-800">{valor}</p>
    </div>
  );
}

// -----------------------------------------------------
// FORMULARIO DE VACANTES
// -----------------------------------------------------

const vacia = () => ({
  puesto: '',
  id_area: '',
  experiencia_min_anios: 0,
  id_nivel_estudios_min: '',
  salario_min: '',
  salario_max: '',
  moneda: 'MXN',
  beneficios: '',
  comisiones: '',
  id_tiempo_contratacion: '',
  hora_entrada: '09:00',
  hora_salida: '18:00',
  dias_laborales: 'Lunes a viernes',
  id_modalidad: '',
  ubicacion: '',
  codigo_postal: '',
  descripcion_puesto: '',
  actividades: '',
  requisitos: '',
  contacto_correo: '',
  contacto_telefono: '',
  duracion_proceso_dias: 15,
  ocultar_nombre_empresa: false,
  ocultar_salario: false,
  fecha_limite: '',
  habilidades: [] as any[],
  idiomas: [] as any[],
  fases: [] as any[],
  preguntas: [] as any[],
});

export function VacanteForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const cat = useCatalogos();

  const habs = useQuery({
    queryKey: ['habilidades'],
    queryFn: () => api.get<any[]>('/api/habilidades'),
  });

  const [f, setF] = useState<any>(vacia());
  const { error, ocupado, ejecutar } = useAccion();

  const carga = useQuery({
    queryKey: ['vac-edit', id],
    enabled: !!id,
    queryFn: () => api.get<any>(`/api/empleador/vacantes/${id}`),
  });

  useEffect(() => {
    const v = carga.data;
    if (!v) return;

    setF({
      ...vacia(),
      ...v,
      hora_entrada: String(v.hora_entrada).slice(0, 5),
      hora_salida: String(v.hora_salida).slice(0, 5),
      beneficios: v.beneficios ?? '',
      comisiones: v.comisiones ?? '',
      ubicacion: v.ubicacion ?? '',
      codigo_postal: v.codigo_postal ?? '',
      preguntas: v.preguntas.map((p: any) => ({
        ...p,
        opciones: p.opciones.map((o: any) => o.texto),
      })),
    });
  }, [carga.data]);

  if (id && carga.isLoading) return <Cargando />;

  const s = (k: string, v: unknown) =>
    setF((x: any) => ({ ...x, [k]: v }));

  const inp = (k: string, props: Record<string, unknown> = {}) => (
    <input
      className="campo"
      value={f[k]}
      onChange={(e) => s(k, e.target.value)}
      {...props}
    />
  );

  const arr = (k: string, i: number, c: string, v: unknown) =>
    s(
      k,
      f[k].map((x: any, j: number) => (j === i ? { ...x, [c]: v } : x))
    );

  const quitar = (k: string, i: number) =>
    s(k, f[k].filter((_: any, j: number) => j !== i));

  const enviar = (e: FormEvent) => {
    e.preventDefault();

    ejecutar(async () => {
      const cuerpo = {
        ...f,
        id_area: Number(f.id_area),
        id_nivel_estudios_min: Number(f.id_nivel_estudios_min),
        id_tiempo_contratacion: Number(f.id_tiempo_contratacion),
        id_modalidad: Number(f.id_modalidad),
        experiencia_min_anios: Number(f.experiencia_min_anios),
        salario_min: Number(f.salario_min),
        salario_max: Number(f.salario_max),
        duracion_proceso_dias: Number(f.duracion_proceso_dias),

        habilidades: f.habilidades.map((h: any) => ({
          id_habilidad: Number(h.id_habilidad),
          nivel: h.nivel || null,
        })),

        idiomas: f.idiomas.map((i: any) => ({
          id_idioma: Number(i.id_idioma),
          id_nivel_idioma: Number(i.id_nivel_idioma),
        })),

        fases: f.fases.map((x: any, i: number) => ({
          orden: i + 1,
          nombre: x.nombre,
          descripcion: x.descripcion || null,
        })),

        preguntas: f.preguntas.map((p: any, i: number) => ({
          orden: i + 1,
          enunciado: p.enunciado,
          id_tipo_pregunta: Number(p.id_tipo_pregunta),
          obligatoria: !!p.obligatoria,
          opciones: [2, 3].includes(Number(p.id_tipo_pregunta))
            ? (p.opciones ?? []).filter((o: string) => o.trim())
            : [],
        })),
      };

      if (id) {
        await api.put(`/api/empleador/vacantes/${id}`, cuerpo);
      } else {
        await api.post('/api/empleador/vacantes', cuerpo);
      }

      nav('/empleador/vacantes');
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
            {id ? '✏️' : '📢'}
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              {id ? 'Editar vacante' : 'Publicar vacante'}
            </h1>
            <p className="mt-1 text-sm text-blue-100">
              {id
                ? 'Actualiza la información de tu publicación.'
                : 'Completa los datos para encontrar al candidato ideal.'}
            </p>
          </div>
        </div>
      </header>

      {error && <Aviso>{error}</Aviso>}

      <form onSubmit={enviar} className="space-y-6">
        <Bloque
          t="Información general"
          descripcion="Define el puesto y el perfil académico que necesitas."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Nombre del puesto">
              {inp('puesto', { required: true, maxLength: 150, placeholder: 'Ej. Desarrollador web' })}
            </Campo>

            <Campo etiqueta="Área">
              <Select
                required
                valor={f.id_area}
                onChange={(v) => s('id_area', v)}
                opciones={cat.data?.areas}
                vacio="Selecciona un área"
              />
            </Campo>

            <Campo etiqueta="Nivel de estudios mínimo">
              <Select
                required
                valor={f.id_nivel_estudios_min}
                onChange={(v) => s('id_nivel_estudios_min', v)}
                opciones={cat.data?.niveles_estudios}
                vacio="Selecciona un nivel"
              />
            </Campo>

            <Campo etiqueta="Experiencia mínima (años)">
              {inp('experiencia_min_anios', { type: 'number', min: 0, required: true })}
            </Campo>
          </div>
        </Bloque>

        <Bloque
          t="Sueldo y contratación"
          descripcion="Establece las condiciones económicas y el tipo de contrato."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Sueldo mínimo (MXN)">
              {inp('salario_min', { type: 'number', min: 0, required: true })}
            </Campo>

            <Campo etiqueta="Sueldo máximo (MXN)">
              {inp('salario_max', { type: 'number', min: 0, required: true })}
            </Campo>

            <Campo etiqueta="Tiempo de contratación">
              <Select
                required
                valor={f.id_tiempo_contratacion}
                onChange={(v) => s('id_tiempo_contratacion', v)}
                opciones={cat.data?.tiempos_contratacion}
                vacio="Selecciona"
              />
            </Campo>

            <Campo etiqueta="Modalidad de trabajo">
              <Select
                required
                valor={f.id_modalidad}
                onChange={(v) => s('id_modalidad', v)}
                opciones={cat.data?.modalidades}
                vacio="Selecciona"
              />
            </Campo>

            <Campo etiqueta="Hora de entrada">
              {inp('hora_entrada', { type: 'time', required: true })}
            </Campo>

            <Campo etiqueta="Hora de salida">
              {inp('hora_salida', { type: 'time', required: true })}
            </Campo>

            <Campo etiqueta="Días laborales">
              {inp('dias_laborales', { required: true, maxLength: 60 })}
            </Campo>

            <Campo etiqueta="Duración estimada del proceso (días)">
              {inp('duracion_proceso_dias', { type: 'number', min: 1, required: true })}
            </Campo>
          </div>
        </Bloque>

        <Bloque
          t="Ubicación y contacto"
          descripcion="Información para localizar el empleo y comunicarse con tu empresa."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Ubicación">
              {inp('ubicacion', { maxLength: 200, placeholder: 'Ciudad o dirección' })}
            </Campo>

            <Campo etiqueta="Código postal">
              {inp('codigo_postal', { maxLength: 10 })}
            </Campo>

            <Campo etiqueta="Fecha límite para postularse">
              {inp('fecha_limite', { type: 'date', required: true })}
            </Campo>

            <Campo etiqueta="Correo de contacto">
              {inp('contacto_correo', { type: 'email', required: true })}
            </Campo>

            <Campo etiqueta="Teléfono de contacto">
              {inp('contacto_telefono', { required: true, maxLength: 20 })}
            </Campo>
          </div>
        </Bloque>

        <Bloque
          t="Descripción de la vacante"
          descripcion="Proporciona información clara para que los candidatos conozcan el puesto."
        >
          <div className="space-y-4">
            {(['descripcion_puesto', 'actividades', 'requisitos', 'beneficios', 'comisiones'] as const).map((k) => (
              <Campo
                key={k}
                etiqueta={{
                  descripcion_puesto: 'Descripción del puesto',
                  actividades: 'Actividades y responsabilidades',
                  requisitos: 'Requisitos',
                  beneficios: 'Beneficios (opcional)',
                  comisiones: 'Comisiones (opcional)',
                }[k]}
              >
                <textarea
                  className="campo min-h-28"
                  rows={3}
                  placeholder={`Escribe ${({
                    descripcion_puesto: 'una descripción del puesto',
                    actividades: 'las actividades principales',
                    requisitos: 'los requisitos del puesto',
                    beneficios: 'los beneficios ofrecidos',
                    comisiones: 'las comisiones',
                  } as Record<string, string>)[k]}...`}
                  required={!['beneficios', 'comisiones'].includes(k)}
                  value={f[k]}
                  onChange={(e) => s(k, e.target.value)}
                />
              </Campo>
            ))}
          </div>
        </Bloque>

        <Bloque
          t="Opciones de privacidad"
          descripcion="Controla qué información se muestra a los candidatos."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:bg-blue-50">
              <input
                className="mt-1 h-4 w-4 accent-blue-700"
                type="checkbox"
                checked={f.ocultar_nombre_empresa}
                onChange={(e) => s('ocultar_nombre_empresa', e.target.checked)}
              />
              <span>
                <span className="block text-sm font-semibold text-slate-800">
                  Ocultar nombre de la empresa
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  La empresa no aparecerá identificada en la publicación.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:bg-blue-50">
              <input
                className="mt-1 h-4 w-4 accent-blue-700"
                type="checkbox"
                checked={f.ocultar_salario}
                onChange={(e) => s('ocultar_salario', e.target.checked)}
              />
              <span>
                <span className="block text-sm font-semibold text-slate-800">
                  Ocultar sueldo
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  El rango salarial no será visible para los candidatos.
                </span>
              </span>
            </label>
          </div>
        </Bloque>

        <Bloque
          t="Habilidades requeridas"
          descripcion="Selecciona los conocimientos que debe tener el candidato."
          agregar={() =>
            s('habilidades', [...f.habilidades, { id_habilidad: '', nivel: '' }])
          }
        >
          {f.habilidades.map((h: any, i: number) => (
            <Linea key={i} quitar={() => quitar('habilidades', i)}>
              <Campo etiqueta="Habilidad">
                <select
                  className="campo"
                  required
                  value={h.id_habilidad}
                  onChange={(e) => arr('habilidades', i, 'id_habilidad', e.target.value)}
                >
                  <option value="">Selecciona una habilidad</option>
                  {habs.data?.map((x) => (
                    <option key={x.id_habilidad} value={x.id_habilidad}>
                      {x.nombre}
                    </option>
                  ))}
                </select>
              </Campo>

              <Campo etiqueta="Nivel (opcional)">
                <input
                  className="campo"
                  placeholder="Ej. Intermedio"
                  value={h.nivel ?? ''}
                  onChange={(e) => arr('habilidades', i, 'nivel', e.target.value)}
                />
              </Campo>
            </Linea>
          ))}
        </Bloque>

        <Bloque
          t="Idiomas requeridos"
          descripcion="Indica los idiomas y niveles necesarios."
          agregar={() =>
            s('idiomas', [...f.idiomas, { id_idioma: '', id_nivel_idioma: '' }])
          }
        >
          {f.idiomas.map((h: any, i: number) => (
            <Linea key={i} quitar={() => quitar('idiomas', i)}>
              <Campo etiqueta="Idioma">
                <Select
                  valor={h.id_idioma}
                  onChange={(v) => arr('idiomas', i, 'id_idioma', v)}
                  opciones={cat.data?.idiomas}
                  vacio="Selecciona idioma"
                  required
                />
              </Campo>

              <Campo etiqueta="Nivel">
                <Select
                  valor={h.id_nivel_idioma}
                  onChange={(v) => arr('idiomas', i, 'id_nivel_idioma', v)}
                  opciones={cat.data?.niveles_idioma}
                  vacio="Selecciona nivel"
                  required
                />
              </Campo>
            </Linea>
          ))}
        </Bloque>

        <Bloque
          t="Fases del proceso de selección"
          descripcion="Define las etapas que deberá superar el candidato."
          agregar={() =>
            s('fases', [...f.fases, { nombre: '', descripcion: '' }])
          }
        >
          {f.fases.map((h: any, i: number) => (
            <Linea key={i} quitar={() => quitar('fases', i)}>
              <Campo etiqueta={`Nombre de la fase ${i + 1}`}>
                <input
                  className="campo"
                  required
                  placeholder={`Ej. ${i === 0 ? 'Entrevista inicial' : 'Evaluación técnica'}`}
                  maxLength={100}
                  value={h.nombre}
                  onChange={(e) => arr('fases', i, 'nombre', e.target.value)}
                />
              </Campo>

              <Campo etiqueta="Descripción">
                <input
                  className="campo"
                  placeholder="Descripción de la etapa"
                  maxLength={300}
                  value={h.descripcion ?? ''}
                  onChange={(e) => arr('fases', i, 'descripcion', e.target.value)}
                />
              </Campo>
            </Linea>
          ))}
        </Bloque>

        <Bloque
          t={`Cuestionario (${f.preguntas.length}/8)`}
          descripcion="Agrega preguntas para conocer mejor a los candidatos."
          agregar={() =>
            f.preguntas.length < 8 &&
            s('preguntas', [
              ...f.preguntas,
              {
                enunciado: '',
                id_tipo_pregunta: 6,
                obligatoria: false,
                opciones: [],
              },
            ])
          }
          deshabilitarAgregar={f.preguntas.length >= 8}
        >
          {f.preguntas.map((p: any, i: number) => (
            <Linea key={i} quitar={() => quitar('preguntas', i)}>
              <div className="sm:col-span-2">
                <Campo etiqueta={`Pregunta ${i + 1}`}>
                  <input
                    className="campo"
                    required
                    placeholder="Escribe el enunciado de la pregunta"
                    maxLength={300}
                    value={p.enunciado}
                    onChange={(e) => arr('preguntas', i, 'enunciado', e.target.value)}
                  />
                </Campo>
              </div>

              <Campo etiqueta="Tipo de pregunta">
                <Select
                  valor={p.id_tipo_pregunta}
                  onChange={(v) => arr('preguntas', i, 'id_tipo_pregunta', v)}
                  opciones={cat.data?.tipos_pregunta}
                />
              </Campo>

              <label className="flex cursor-pointer items-center gap-2 self-end rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-blue-700"
                  checked={!!p.obligatoria}
                  onChange={(e) => arr('preguntas', i, 'obligatoria', e.target.checked)}
                />
                Pregunta obligatoria
              </label>

              {[2, 3].includes(Number(p.id_tipo_pregunta)) && (
                <div className="sm:col-span-2">
                  <Campo etiqueta="Opciones de respuesta">
                    <textarea
                      className="campo min-h-24"
                      rows={3}
                      placeholder={'Una opción por línea (mínimo 2)'}
                      value={(p.opciones ?? []).join('\n')}
                      onChange={(e) =>
                        arr('preguntas', i, 'opciones', e.target.value.split('\n'))
                      }
                    />
                  </Campo>
                </div>
              )}
            </Linea>
          ))}

          {id && (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              Si la vacante ya recibió postulaciones, el cuestionario no cambia.
            </p>
          )}
        </Bloque>

        <div className="sticky bottom-3 z-10 flex flex-wrap justify-end gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur">
          <Link
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            to="/empleador/vacantes"
          >
            Cancelar
          </Link>

          <button
            className="rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={ocupado}
          >
            {ocupado
              ? 'Procesando...'
              : id
                ? 'Guardar cambios'
                : 'Publicar vacante'}
          </button>
        </div>
      </form>
    </div>
  );
}

// -----------------------------------------------------
// COMPONENTES AUXILIARES DEL FORMULARIO
// -----------------------------------------------------

function Bloque({
  t,
  descripcion,
  agregar,
  deshabilitarAgregar = false,
  children,
}: {
  t: string;
  descripcion?: string;
  agregar?: () => void;
  deshabilitarAgregar?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800">{t}</h2>
          {descripcion && (
            <p className="mt-1 text-sm text-slate-500">{descripcion}</p>
          )}
        </div>

        {agregar && (
          <button
            type="button"
            disabled={deshabilitarAgregar}
            className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={agregar}
          >
            + Agregar
          </button>
        )}
      </div>

      {children ? (
        <div className="space-y-3">{children}</div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
          <p className="text-sm text-slate-500">
            No hay registros en esta sección.
            {agregar && ' Utiliza el botón Agregar para comenzar.'}
          </p>
        </div>
      )}
    </section>
  );
}

function Linea({
  quitar,
  children,
}: {
  quitar: () => void;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
      {children}

      <div className="flex justify-end border-t border-slate-200 pt-2 sm:col-span-2">
        <button
          type="button"
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
          onClick={quitar}
        >
          Quitar registro
        </button>
      </div>
    </div>
  );
}

// -----------------------------------------------------
// LISTA DE CANDIDATOS
// -----------------------------------------------------

export function Candidatos() {
  const { id } = useParams();

  const q = useQuery({
    queryKey: ['cands', id],
    queryFn: () =>
      api.get<any[]>(`/api/empleador/vacantes/${id}/postulaciones`),
  });

  if (q.isLoading) return <Cargando />;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
            👥
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Candidatos</h1>
            <p className="mt-1 text-sm text-blue-100">
              Revisa las personas interesadas en tu vacante.
            </p>
          </div>
        </div>
      </header>

      <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
        <p className="text-sm text-blue-900">
          <strong>{q.data?.length ?? 0}</strong> candidato(s) han enviado su postulación.
        </p>
      </div>

      {q.data?.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <div className="mb-3 text-4xl">👤</div>
          <h2 className="font-semibold text-slate-800">Todavía no hay postulaciones</h2>
          <p className="mt-1 text-sm text-slate-500">
            Cuando alguien se postule a esta vacante, aparecerá aquí.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="p-4">Candidato</th>
                    <th className="p-4">Habilidades técnicas</th>
                    <th className="p-4">Habilidades blandas</th>
                    <th className="p-4">Estado</th>
                    <th className="p-4">Postulación</th>
                    <th className="p-4">Acción</th>
                  </tr>
                </thead>

                <tbody>
                  {q.data?.map((c) => (
                    <tr
                      key={c.id_postulacion}
                      className="border-t border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="p-4 font-semibold text-slate-800">
                        {c.candidato}
                      </td>
                      <td className="max-w-xs p-4 text-slate-600">
                        {c.habilidades_tecnicas || '—'}
                      </td>
                      <td className="max-w-xs p-4 text-slate-600">
                        {c.habilidades_blandas || '—'}
                      </td>
                      <td className="p-4">
                        <EstadoBadge estado={c.estado} />
                      </td>
                      <td className="p-4 text-slate-500">
                        {fecha(c.fecha_postulacion)}
                      </td>
                      <td className="p-4">
                        <Link
                          className="inline-flex rounded-lg bg-blue-50 px-3 py-2 font-semibold text-blue-800 transition hover:bg-blue-100"
                          to={`/empleador/postulaciones/${c.id_postulacion}`}
                        >
                          Ver perfil →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-3 md:hidden">
            {q.data?.map((c) => (
              <article
                key={c.id_postulacion}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-800">{c.candidato}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Postulado: {fecha(c.fecha_postulacion)}
                    </p>
                  </div>
                  <EstadoBadge estado={c.estado} />
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-700">Habilidades técnicas</p>
                    <p className="mt-1 text-slate-500">
                      {c.habilidades_tecnicas || '—'}
                    </p>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-700">Habilidades blandas</p>
                    <p className="mt-1 text-slate-500">
                      {c.habilidades_blandas || '—'}
                    </p>
                  </div>
                </div>

                <Link
                  className="mt-4 block rounded-lg bg-blue-700 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-blue-800"
                  to={`/empleador/postulaciones/${c.id_postulacion}`}
                >
                  Ver perfil del candidato
                </Link>
              </article>
            ))}
          </div>
        </>
      )}

      <Link
        className="inline-flex rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        to="/empleador/vacantes"
      >
        ← Volver a mis vacantes
      </Link>
    </div>
  );
}

// -----------------------------------------------------
// DETALLE DEL CANDIDATO
// -----------------------------------------------------

export function CandidatoDetalle() {
  const { id } = useParams();
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ['cand', id],
    queryFn: () => api.get<any>(`/api/empleador/postulaciones/${id}`),
  });

  const { error, ok, ejecutar } = useAccion();

  if (q.isLoading) return <Cargando />;

  const c = q.data;

  const cambiar = (estado: string, msg: string) => {
    if (confirm(msg)) {
      ejecutar(async () => {
        await api.post(`/api/empleador/postulaciones/${id}/estado`, { estado });
        await qc.invalidateQueries({ queryKey: ['cand', id] });
      }, 'Estado actualizado.');
    }
  };

  const final = [3, 4, 5].includes(c.id_estado_postulacion);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
            👤
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              {c.nombre} {c.apellido}
            </h1>
            <p className="mt-1 text-sm text-blue-100">
              Información del candidato
            </p>
          </div>
        </div>
      </header>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Vacante solicitada
          </p>
          <h2 className="mt-1 font-bold text-slate-800">{c.puesto}</h2>
        </div>
        <EstadoBadge estado={c.estado} />
      </section>

      {error && <Aviso>{error}</Aviso>}
      {ok && <Aviso tipo="ok">{ok}</Aviso>}

      <Bloque t="Información de contacto" descripcion="Datos proporcionados por el candidato.">
        <div className="grid gap-4 sm:grid-cols-2">
          <DatoPerfil etiqueta="Teléfono" valor={c.telefono} />
          <DatoPerfil etiqueta="Correo electrónico" valor={c.correo} />
          <DatoPerfil etiqueta="Ubicación" valor={c.ubicacion} />
          <DatoPerfil etiqueta="Código postal" valor={c.codigo_postal} />
        </div>
        <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
          Puedes contactar al candidato directamente utilizando los datos proporcionados.
        </p>
      </Bloque>

      <Bloque t="Habilidades del candidato" descripcion="Conocimientos y competencias registrados en su CV.">
        {c.habilidades.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {c.habilidades.map((h: any, i: number) => (
              <span
                key={i}
                className="rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-800"
              >
                {h.nombre}
                {h.nivel ? ` · ${h.nivel}` : ''}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Sin habilidades registradas.</p>
        )}
      </Bloque>

      {c.respuestas.length > 0 && (
        <Bloque t="Respuestas del cuestionario" descripcion="Respuestas proporcionadas durante la postulación.">
          <div className="space-y-3">
            {c.respuestas.map((r: any) => (
              <div
                key={r.orden}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Pregunta {r.orden}
                </p>
                <h3 className="mt-1 font-semibold text-slate-800">
                  {r.enunciado}
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                  {r.respuesta}
                </p>
              </div>
            ))}
          </div>
        </Bloque>
      )}

      <Bloque t="Documentos del candidato" descripcion="Consulta el currículum y los archivos adjuntos.">
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          onClick={() =>
            ejecutar(async () =>
              abrirBlob(
                await api.get<Blob>(`/api/empleador/postulaciones/${id}/cv`)
              )
            )
          }
        >
          📄 Ver CV (PDF)
        </button>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-700">
            Archivos adjuntos
          </h3>

          {c.adjuntos.length > 0 ? (
            <ul className="space-y-2">
              {c.adjuntos.map((a: any) => (
                <li
                  key={a.id_adjunto}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <span className="break-all text-sm text-slate-700">
                    📎 {a.nombre_archivo}
                  </span>

                  <button
                    className="text-sm font-semibold text-blue-700 hover:underline"
                    onClick={() =>
                      ejecutar(async () =>
                        abrirBlob(
                          await api.get<Blob>(
                            `/api/empleador/postulaciones/${id}/adjuntos/${a.id_adjunto}`
                          ),
                          a.nombre_archivo
                        )
                      )
                    }
                  >
                    Abrir archivo
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">
              El candidato no ha adjuntado documentos adicionales.
            </p>
          )}
        </div>
      </Bloque>

      <Bloque t="Gestión de la postulación" descripcion="Actualiza el estado del proceso de selección.">
        {!final ? (
          <div className="flex flex-wrap gap-3">
            {c.id_estado_postulacion === 1 && (
              <button
                className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                onClick={() =>
                  cambiar('EN_PROCESO', 'Pasar al candidato a «En proceso».')
                }
              >
                Pasar a En proceso
              </button>
            )}

            {c.id_estado_postulacion === 2 && (
              <button
                className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
                onClick={() =>
                  cambiar(
                    'CONTRATADO',
                    'Registrar la contratación. No se puede deshacer.'
                  )
                }
              >
                ✓ Marcar como contratado
              </button>
            )}

            <button
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
              onClick={() =>
                cambiar(
                  'RECHAZADO',
                  'Rechazar al candidato. No se puede deshacer.'
                )
              }
            >
              Rechazar candidato
            </button>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">
            Este estado es definitivo. Ya no es posible modificar esta postulación.
          </p>
        )}
      </Bloque>

      <Link
        className="inline-flex rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        to={`/empleador/vacantes/${c.id_vacante}/candidatos`}
      >
        ← Volver a candidatos
      </Link>
    </div>
  );
}

function DatoPerfil({ etiqueta, valor }: { etiqueta: string; valor: ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {etiqueta}
      </p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {valor || 'No proporcionado'}
      </p>
    </div>
  );
}

// -----------------------------------------------------
// CONTRATACIONES
// -----------------------------------------------------

export function Contrataciones() {
  const q = useQuery({
    queryKey: ['contrat'],
    queryFn: () => api.get<any[]>('/api/empleador/contrataciones'),
  });

  if (q.isLoading) return <Cargando />;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
            🤝
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Contrataciones</h1>
            <p className="mt-1 text-sm text-blue-100">
              Consulta el historial de candidatos contratados.
            </p>
          </div>
        </div>
      </header>

      <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
        <p className="text-sm text-blue-900">
          <strong>{q.data?.length ?? 0}</strong> contratación(es) registradas.
        </p>
      </div>

      {q.data?.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <div className="mb-3 text-4xl">🤝</div>
          <h2 className="font-semibold text-slate-800">
            Aún no hay contrataciones
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Los candidatos que marques como contratados aparecerán en esta sección.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="p-4">Empleado</th>
                    <th className="p-4">Puesto</th>
                    <th className="p-4">Empresa</th>
                    <th className="p-4">Fecha de contratación</th>
                  </tr>
                </thead>

                <tbody>
                  {q.data?.map((c) => (
                    <tr
                      key={c.id_contratacion}
                      className="border-t border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="p-4 font-semibold text-slate-800">
                        {c.empleado}
                      </td>
                      <td className="p-4 text-slate-600">{c.puesto}</td>
                      <td className="p-4 text-slate-600">{c.empresa}</td>
                      <td className="p-4 text-slate-500">
                        {fecha(c.fecha_contratacion)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-3 sm:hidden">
            {q.data?.map((c) => (
              <article
                key={c.id_contratacion}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-xl">
                    ✓
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{c.empleado}</h3>
                    <p className="text-xs text-slate-500">
                      Contratación registrada
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm">
                  <DatoPerfil etiqueta="Puesto" valor={c.puesto} />
                  <DatoPerfil etiqueta="Empresa" valor={c.empresa} />
                  <DatoPerfil
                    etiqueta="Fecha de contratación"
                    valor={fecha(c.fecha_contratacion)}
                  />
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
