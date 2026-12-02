
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { abrirBlob, api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Aviso, Campo, Cargando, EstadoBadge, fecha, Select, useAccion, useCatalogos } from '../components/ui';

type CvResumen = {
  id_cv: number;
  nombre_cv: string;
  es_principal: boolean;
  puesto_buscado: string | null;
  actualizado_en: string;
};

export function Cvs() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const { refrescar } = useAuth();
  const [nombre, setNombre] = useState('');
  const q = useQuery({
    queryKey: ['cvs'],
    queryFn: () => api.get<CvResumen[]>('/api/empleado/cvs'),
  });
  const { error, ocupado, ejecutar } = useAccion();

  const recargar = async () => {
    await qc.invalidateQueries({ queryKey: ['cvs'] });
    refrescar();
  };

  const crear = () => ejecutar(async () => {
    const cv = await api.post<{ id_cv: number }>('/api/empleado/cvs', {
      nombre_cv: nombre,
    });
    await recargar();
    nav(`/empleado/cvs/${cv.id_cv}`);
  });

  if (q.isLoading) return <Cargando />;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
            <span>📄</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Mis currículums</h1>
            <p className="mt-1 text-sm text-blue-100">
              Administra tus CV y elige cuál utilizar al postularte.
            </p>
          </div>
        </div>
      </header>

      <section className="rounded-xl border border-blue-100 bg-blue-50 p-4">
        <div className="flex gap-3">
          <span className="text-xl">💡</span>
          <div>
            <h2 className="font-semibold text-blue-900">¿Cómo funciona el CV principal?</h2>
            <p className="mt-1 text-sm text-blue-800">
              El CV principal es el que se envía automáticamente cuando te postulas
              a una vacante. Puedes cambiarlo en cualquier momento.
            </p>
          </div>
        </div>
      </section>

      {error && <Aviso>{error}</Aviso>}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Tus currículums</h2>
            <p className="text-sm text-slate-500">
              {q.data?.length ?? 0} CV registrados
            </p>
          </div>
        </div>

        {q.data?.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-5 py-12 text-center">
            <div className="mb-3 text-4xl">📁</div>
            <h3 className="font-semibold text-slate-800">Aún no tienes currículums</h3>
            <p className="mt-1 text-sm text-slate-500">
              Crea tu primer CV para comenzar a postularte.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {q.data?.map((c) => (
              <article
                key={c.id_cv}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                  c.es_principal ? 'border-green-300 ring-1 ring-green-100' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-2xl">
                    📄
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words font-bold text-slate-800">{c.nombre_cv}</h3>
                      {c.es_principal && (
                        <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
                          ✓ Principal
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {c.puesto_buscado ?? 'Sin puesto buscado'}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      Actualizado: {fecha(c.actualizado_en)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {!c.es_principal && (
                    <button
                      className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-medium text-green-800 transition hover:bg-green-100"
                      onClick={() =>
                        ejecutar(async () => {
                          await api.post(`/api/empleado/cvs/${c.id_cv}/principal`);
                          await recargar();
                        })
                      }
                    >
                      Hacer principal
                    </button>
                  )}
                  <Link
                    className="ml-auto rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
                    to={`/empleado/cvs/${c.id_cv}`}
                  >
                    Editar CV →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
            ➕
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Crear un nuevo CV</h2>
            <p className="text-sm text-slate-500">
              Puedes tener distintos currículums según el puesto al que quieras aplicar.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Campo etiqueta="Nombre del nuevo CV">
              <input
                className="campo"
                maxLength={100}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. CV de ventas"
              />
            </Campo>
          </div>
          <button
            className="rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={ocupado || !nombre.trim()}
            onClick={crear}
          >
            {ocupado ? 'Creando...' : 'Crear CV'}
          </button>
        </div>
      </section>
    </div>
  );
}

type Cv = {
  id_cv: number;
  nombre_cv: string;
  puesto_buscado: string | null;
  sueldo_buscado: number | null;
  id_area_buscada: number | null;
  imagen_url: string | null;
  formaciones: any[];
  experiencias: any[];
  certificados: any[];
  idiomas: any[];
  habilidades: any[];
  adjuntos: any[];
};

export function CvEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const cat = useCatalogos();

  const q = useQuery({
    queryKey: ['cv', id],
    queryFn: () => api.get<Cv>(`/api/empleado/cvs/${id}`),
  });

  const habs = useQuery({
    queryKey: ['habilidades'],
    queryFn: () =>
      api.get<{ id_habilidad: number; nombre: string; id_tipo_habilidad: number }[]>(
        '/api/habilidades'
      ),
  });

  const [cv, setCv] = useState<Cv | null>(null);
  const { error, ok, ocupado, ejecutar } = useAccion();

  useEffect(() => {
    if (q.data) setCv(q.data);
  }, [q.data]);

  if (!cv) return <Cargando />;

  const set = (k: keyof Cv, v: unknown) => setCv({ ...cv, [k]: v });

  const lista = (
    k: 'formaciones' | 'experiencias' | 'certificados' | 'idiomas' | 'habilidades',
    i: number,
    campo: string,
    v: unknown
  ) => set(k, cv[k].map((x, j) => (j === i ? { ...x, [campo]: v } : x)));

  const quitar = (
    k: 'formaciones' | 'experiencias' | 'certificados' | 'idiomas' | 'habilidades',
    i: number
  ) => set(k, cv[k].filter((_, j) => j !== i));

  const num = (v: string) => (v === '' ? null : Number(v));

  const guardar = () =>
    ejecutar(async () => {
      await api.put(`/api/empleado/cvs/${id}`, {
        nombre_cv: cv.nombre_cv,
        puesto_buscado: cv.puesto_buscado || null,
        sueldo_buscado: cv.sueldo_buscado,
        id_area_buscada: cv.id_area_buscada,
        formaciones: cv.formaciones.map((f) => ({
          id_nivel_estudios: Number(f.id_nivel_estudios),
          carrera: f.carrera || null,
          lugar_estudio: f.lugar_estudio,
          fecha_inicio: f.fecha_inicio || null,
          fecha_fin: f.fecha_fin || null,
        })),
        experiencias: cv.experiencias.map((x) => ({
          puesto: x.puesto,
          empresa: x.empresa,
          fecha_inicio: x.fecha_inicio,
          fecha_fin: x.fecha_fin || null,
          logros: x.logros || null,
          actividades: x.actividades || null,
        })),
        certificados: cv.certificados.map((c) => ({
          tipo: c.tipo,
          nombre: c.nombre,
          institucion: c.institucion || null,
          fecha_obtencion: c.fecha_obtencion || null,
        })),
        idiomas: cv.idiomas.map((i) => ({
          id_idioma: Number(i.id_idioma),
          id_nivel_idioma: Number(i.id_nivel_idioma),
        })),
        habilidades: cv.habilidades.map((h) => ({
          id_habilidad: Number(h.id_habilidad),
          nivel: h.nivel || null,
        })),
      });

      await qc.invalidateQueries({ queryKey: ['cv', id] });
      await qc.invalidateQueries({ queryKey: ['cvs'] });
    }, 'CV guardado.');

  const subir = (url: string, archivo?: File | null) =>
    archivo &&
    ejecutar(async () => {
      await api.upload(url, archivo);
      await qc.invalidateQueries({ queryKey: ['cv', id] });
    }, 'Archivo cargado.');

  const borrar = () =>
    ejecutar(async () => {
      await api.del(`/api/empleado/cvs/${id}`);
      await qc.invalidateQueries({ queryKey: ['cvs'] });
      nav('/empleado/cvs');
    });

  const vistaPrevia = () =>
    ejecutar(async () => abrirBlob(await api.get<Blob>(`/api/empleado/cvs/${id}/pdf`)));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
            📄
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Editar currículum</h1>
            <p className="mt-1 text-sm text-blue-100">
              Completa tu información para crear un perfil profesional.
            </p>
          </div>
        </div>
      </header>

      {error && <Aviso>{error}</Aviso>}
      {ok && <Aviso tipo="ok">{ok}</Aviso>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-800">Información general</h2>
          <p className="text-sm text-slate-500">Datos principales de tu currículum.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre del CV">
            <input
              className="campo"
              maxLength={100}
              value={cv.nombre_cv}
              onChange={(e) => set('nombre_cv', e.target.value)}
            />
          </Campo>

          <Campo etiqueta="Puesto buscado">
            <input
              className="campo"
              maxLength={150}
              value={cv.puesto_buscado ?? ''}
              onChange={(e) => set('puesto_buscado', e.target.value)}
            />
          </Campo>

          <Campo etiqueta="Sueldo buscado (MXN)">
            <input
              className="campo"
              type="number"
              min={0}
              value={cv.sueldo_buscado ?? ''}
              onChange={(e) => set('sueldo_buscado', num(e.target.value))}
            />
          </Campo>

          <Campo etiqueta="Área buscada">
            <Select
              valor={cv.id_area_buscada}
              onChange={(v) => set('id_area_buscada', num(v))}
              opciones={cat.data?.areas}
              vacio="Sin especificar"
            />
          </Campo>

          <div className="sm:col-span-2">
            <span className="etiqueta">Fotografía (JPG o PNG, hasta 5 MB)</span>
            <div className="mt-2 flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
              {cv.imagen_url ? (
                <img
                  src={cv.imagen_url}
                  alt="Foto del CV"
                  className="h-24 w-24 rounded-xl border border-slate-200 object-cover shadow-sm"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-slate-200 text-3xl">
                  👤
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-700">
                  Agrega una fotografía a tu currículum
                </p>
                <p className="mb-3 text-xs text-slate-500">
                  Selecciona una imagen en formato JPG o PNG.
                </p>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) =>
                    subir(`/api/empleado/cvs/${id}/imagen`, e.target.files?.[0])
                  }
                  className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-100 file:px-3 file:py-2 file:font-medium file:text-blue-800 hover:file:bg-blue-200"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <Seccion
        titulo="Experiencia laboral"
        descripcion="Describe los puestos y actividades que has realizado."
        agregar={() =>
          set('experiencias', [
            ...cv.experiencias,
            { puesto: '', empresa: '', fecha_inicio: '' },
          ])
        }
      >
        {cv.experiencias.map((x, i) => (
          <Fila key={i} quitar={() => quitar('experiencias', i)}>
            <Campo etiqueta="Puesto">
              <input
                className="campo"
                placeholder="Ej. Desarrollador web"
                value={x.puesto}
                onChange={(e) => lista('experiencias', i, 'puesto', e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Empresa">
              <input
                className="campo"
                placeholder="Nombre de la empresa"
                value={x.empresa}
                onChange={(e) => lista('experiencias', i, 'empresa', e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Fecha de inicio">
              <input
                className="campo"
                type="date"
                value={x.fecha_inicio ?? ''}
                onChange={(e) => lista('experiencias', i, 'fecha_inicio', e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Fecha de término">
              <input
                className="campo"
                type="date"
                value={x.fecha_fin ?? ''}
                onChange={(e) => lista('experiencias', i, 'fecha_fin', e.target.value)}
              />
            </Campo>
            <div className="sm:col-span-2">
              <Campo etiqueta="Actividades realizadas">
                <textarea
                  className="campo min-h-24"
                  placeholder="Describe tus principales responsabilidades..."
                  value={x.actividades ?? ''}
                  onChange={(e) => lista('experiencias', i, 'actividades', e.target.value)}
                />
              </Campo>
            </div>
            <div className="sm:col-span-2">
              <Campo etiqueta="Logros">
                <textarea
                  className="campo min-h-24"
                  placeholder="Menciona resultados o logros importantes..."
                  value={x.logros ?? ''}
                  onChange={(e) => lista('experiencias', i, 'logros', e.target.value)}
                />
              </Campo>
            </div>
          </Fila>
        ))}
      </Seccion>

      <Seccion
        titulo="Formación académica"
        descripcion="Registra tus estudios y preparación académica."
        agregar={() =>
          set('formaciones', [
            ...cv.formaciones,
            { id_nivel_estudios: '', lugar_estudio: '' },
          ])
        }
      >
        {cv.formaciones.map((x, i) => (
          <Fila key={i} quitar={() => quitar('formaciones', i)}>
            <Campo etiqueta="Nivel de estudios">
              <Select
                valor={x.id_nivel_estudios}
                onChange={(v) => lista('formaciones', i, 'id_nivel_estudios', v)}
                opciones={cat.data?.niveles_estudios}
                vacio="Seleccionar nivel"
              />
            </Campo>
            <Campo etiqueta="Carrera o especialidad">
              <input
                className="campo"
                placeholder="Ej. Ingeniería en Sistemas"
                value={x.carrera ?? ''}
                onChange={(e) => lista('formaciones', i, 'carrera', e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Institución">
              <input
                className="campo"
                placeholder="Nombre de la escuela"
                value={x.lugar_estudio}
                onChange={(e) => lista('formaciones', i, 'lugar_estudio', e.target.value)}
              />
            </Campo>
            <div className="grid grid-cols-2 gap-2">
              <Campo etiqueta="Inicio">
                <input
                  className="campo"
                  type="date"
                  value={x.fecha_inicio ?? ''}
                  onChange={(e) => lista('formaciones', i, 'fecha_inicio', e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Fin">
                <input
                  className="campo"
                  type="date"
                  value={x.fecha_fin ?? ''}
                  onChange={(e) => lista('formaciones', i, 'fecha_fin', e.target.value)}
                />
              </Campo>
            </div>
          </Fila>
        ))}
      </Seccion>

      <Seccion
        titulo="Certificados y diplomados"
        descripcion="Añade cursos, certificaciones y formación complementaria."
        agregar={() =>
          set('certificados', [
            ...cv.certificados,
            { tipo: 'Certificado', nombre: '' },
          ])
        }
      >
        {cv.certificados.map((x, i) => (
          <Fila key={i} quitar={() => quitar('certificados', i)}>
            <Campo etiqueta="Tipo">
              <select
                className="campo"
                value={x.tipo}
                onChange={(e) => lista('certificados', i, 'tipo', e.target.value)}
              >
                <option>Certificado</option>
                <option>Diplomado</option>
              </select>
            </Campo>
            <Campo etiqueta="Nombre">
              <input
                className="campo"
                placeholder="Nombre del certificado"
                value={x.nombre}
                onChange={(e) => lista('certificados', i, 'nombre', e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Institución">
              <input
                className="campo"
                placeholder="Institución emisora"
                value={x.institucion ?? ''}
                onChange={(e) => lista('certificados', i, 'institucion', e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Fecha de obtención">
              <input
                className="campo"
                type="date"
                value={x.fecha_obtencion ?? ''}
                onChange={(e) => lista('certificados', i, 'fecha_obtencion', e.target.value)}
              />
            </Campo>
          </Fila>
        ))}
      </Seccion>

      <Seccion
        titulo="Idiomas"
        descripcion="Indica los idiomas que dominas y tu nivel de conocimiento."
        agregar={() =>
          set('idiomas', [
            ...cv.idiomas,
            { id_idioma: '', id_nivel_idioma: '' },
          ])
        }
      >
        {cv.idiomas.map((x, i) => (
          <Fila key={i} quitar={() => quitar('idiomas', i)}>
            <Campo etiqueta="Idioma">
              <Select
                valor={x.id_idioma}
                onChange={(v) => lista('idiomas', i, 'id_idioma', v)}
                opciones={cat.data?.idiomas}
                vacio="Seleccionar idioma"
              />
            </Campo>
            <Campo etiqueta="Nivel">
              <Select
                valor={x.id_nivel_idioma}
                onChange={(v) => lista('idiomas', i, 'id_nivel_idioma', v)}
                opciones={cat.data?.niveles_idioma}
                vacio="Seleccionar nivel"
              />
            </Campo>
          </Fila>
        ))}
      </Seccion>

      <Seccion
        titulo="Habilidades"
        descripcion="Agrega tus conocimientos técnicos y habilidades personales."
        agregar={() =>
          set('habilidades', [
            ...cv.habilidades,
            { id_habilidad: '', nivel: '' },
          ])
        }
      >
        {cv.habilidades.map((x, i) => (
          <Fila key={i} quitar={() => quitar('habilidades', i)}>
            <Campo etiqueta="Habilidad">
              <select
                className="campo"
                value={x.id_habilidad}
                onChange={(e) => lista('habilidades', i, 'id_habilidad', e.target.value)}
              >
                <option value="">Seleccionar habilidad</option>
                {habs.data?.map((h) => (
                  <option key={h.id_habilidad} value={h.id_habilidad}>
                    {h.nombre} ({h.id_tipo_habilidad === 2 ? 'técnica' : 'blanda'})
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Nivel de dominio">
              <input
                className="campo"
                placeholder="Ej. Básico, intermedio, avanzado"
                maxLength={200}
                value={x.nivel ?? ''}
                onChange={(e) => lista('habilidades', i, 'nivel', e.target.value)}
              />
            </Campo>
          </Fila>
        ))}
      </Seccion>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-xl">
            📎
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Archivos adjuntos</h2>
            <p className="text-sm text-slate-500">
              Documentos complementarios en PDF, JPG o PNG (hasta 10 MB).
            </p>
          </div>
        </div>

        {cv.adjuntos.length > 0 ? (
          <ul className="mb-4 space-y-2">
            {cv.adjuntos.map((a) => (
              <li
                key={a.id_adjunto}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="text-xl">📄</span>
                  <span className="break-all text-sm font-medium text-slate-700">
                    {a.nombre_archivo}
                  </span>
                </div>
                <div className="flex shrink-0 gap-3">
                  <button
                    className="text-sm font-medium text-blue-700 hover:underline"
                    onClick={() =>
                      ejecutar(async () =>
                        abrirBlob(
                          await api.get<Blob>(`/api/empleado/adjuntos/${a.id_adjunto}`),
                          a.nombre_archivo
                        )
                      )
                    }
                  >
                    Ver archivo
                  </button>
                  <button
                    className="text-sm font-medium text-red-600 hover:underline"
                    onClick={() =>
                      ejecutar(async () => {
                        await api.del(`/api/empleado/adjuntos/${a.id_adjunto}`);
                        await qc.invalidateQueries({ queryKey: ['cv', id] });
                      })
                    }
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-4 rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
            Todavía no has agregado archivos.
          </p>
        )}

        <div className="rounded-xl border-2 border-dashed border-slate-300 p-4">
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Seleccionar archivo
          </label>
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-100 file:px-3 file:py-2 file:font-medium file:text-blue-800 hover:file:bg-blue-200"
            onChange={(e) => {
              subir(`/api/empleado/cvs/${id}/adjuntos`, e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </section>

      <section className="sticky bottom-3 z-10 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="hidden text-sm text-slate-500 sm:block">
            Recuerda guardar los cambios antes de salir.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className="rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
              disabled={ocupado}
              onClick={guardar}
            >
              {ocupado ? 'Guardando...' : 'Guardar CV'}
            </button>
            <button
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              disabled={ocupado}
              onClick={vistaPrevia}
            >
              Vista previa PDF
            </button>
            <button
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
              disabled={ocupado}
              onClick={() => {
                if (confirm('¿Eliminar este CV?')) borrar();
              }}
            >
              Eliminar
            </button>
            <Link
              className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 transition hover:bg-slate-50"
              to="/empleado/cvs"
            >
              Volver
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function Seccion({
  titulo,
  descripcion,
  agregar,
  children,
}: {
  titulo: string;
  descripcion?: string;
  agregar: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800">{titulo}</h2>
          {descripcion && <p className="mt-1 text-sm text-slate-500">{descripcion}</p>}
        </div>
        <button
          type="button"
          className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-100"
          onClick={agregar}
        >
          + Agregar
        </button>
      </div>

      {children ? (
        <div className="space-y-3">{children}</div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
          <p className="text-sm text-slate-500">
            No hay registros en esta sección. Utiliza el botón Agregar para comenzar.
          </p>
        </div>
      )}
    </section>
  );
}

function Fila({ quitar, children }: { quitar: () => void; children: ReactNode }) {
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

type Post = {
  id_postulacion: number;
  id_vacante: number;
  puesto: string;
  empresa: string | null;
  id_estado_postulacion: number;
  estado: string;
  fecha_postulacion: string;
  estado_vacante: string;
};

export function MisPostulaciones() {
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ['mis-post'],
    queryFn: () => api.get<Post[]>('/api/empleado/postulaciones'),
  });

  const { error, ejecutar } = useAccion();

  if (q.isLoading) return <Cargando />;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
            📋
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Mis postulaciones</h1>
            <p className="mt-1 text-sm text-blue-100">
              Consulta el estado de los procesos de selección en los que participas.
            </p>
          </div>
        </div>
      </header>

      <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <div className="flex gap-3">
          <span className="text-xl">⚠️</span>
          <p className="text-sm text-amber-900">
            Si te das de baja de un proceso, ya no podrás volver a postularte a esa vacante.
          </p>
        </div>
      </section>

      {error && <Aviso>{error}</Aviso>}

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Historial de postulaciones</h2>
            <p className="text-sm text-slate-500">
              {q.data?.length ?? 0} procesos registrados
            </p>
          </div>
        </div>

        {q.data?.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-5 py-12 text-center">
            <div className="mb-3 text-4xl">🔎</div>
            <h3 className="font-semibold text-slate-800">Aún no tienes postulaciones</h3>
            <p className="mt-1 text-sm text-slate-500">
              Explora las vacantes disponibles y encuentra una oportunidad para ti.
            </p>
            <Link
              className="mt-4 inline-flex rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white transition hover:bg-blue-800"
              to="/"
            >
              Buscar vacantes
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {q.data?.map((p) => (
              <article
                key={p.id_postulacion}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-2xl">
                    💼
                  </div>

                  <div className="min-w-0 flex-1">
                    <Link
                      className="text-lg font-bold text-blue-800 transition hover:text-blue-600 hover:underline"
                      to={`/vacantes/${p.id_vacante}`}
                    >
                      {p.puesto}
                    </Link>
                    <p className="mt-1 text-sm text-slate-600">
                      {p.empresa ?? 'Empresa confidencial'}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Postulación enviada: {fecha(p.fecha_postulacion)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <EstadoBadge estado={p.estado} />

                    <button
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-800 transition hover:bg-blue-100"
                      onClick={() =>
                        ejecutar(async () =>
                          abrirBlob(
                            await api.get<Blob>(
                              `/api/empleado/postulaciones/${p.id_postulacion}/cv`
                            )
                          )
                        )
                      }
                    >
                      Ver CV enviado
                    </button>

                    {(p.id_estado_postulacion === 1 || p.id_estado_postulacion === 2) && (
                      <button
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
                        onClick={() => {
                          if (
                            confirm(
                              '¿Darte de baja de este proceso? No se puede deshacer.'
                            )
                          ) {
                            ejecutar(async () => {
                              await api.post(
                                `/api/empleado/postulaciones/${p.id_postulacion}/baja`
                              );
                              await qc.invalidateQueries({ queryKey: ['mis-post'] });
                            });
                          }
                        }}
                      >
                        Darme de baja
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
