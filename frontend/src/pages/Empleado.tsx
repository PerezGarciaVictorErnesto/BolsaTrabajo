import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { abrirBlob, api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Aviso, Campo, Cargando, EstadoBadge, fecha, Select, useAccion, useCatalogos } from '../components/ui';

type CvResumen = { id_cv: number; nombre_cv: string; es_principal: boolean; puesto_buscado: string | null; actualizado_en: string };

export function Cvs() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const { refrescar } = useAuth();
  const [nombre, setNombre] = useState('');
  const q = useQuery({ queryKey: ['cvs'], queryFn: () => api.get<CvResumen[]>('/api/empleado/cvs') });
  const { error, ocupado, ejecutar } = useAccion();
  const recargar = async () => { await qc.invalidateQueries({ queryKey: ['cvs'] }); refrescar(); };
  const crear = () => ejecutar(async () => {
    const cv = await api.post<{ id_cv: number }>('/api/empleado/cvs', { nombre_cv: nombre });
    await recargar(); nav(`/empleado/cvs/${cv.id_cv}`);
  });
  if (q.isLoading) return <Cargando />;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Mis CV</h1>
      <p className="text-sm text-slate-600">El CV principal es el que se envía a la vacante al postularte. Cámbialo aquí antes de postularte.</p>
      {error && <Aviso>{error}</Aviso>}
      <ul className="space-y-2">
        {q.data?.map((c) => (
          <li key={c.id_cv} className="tarjeta flex flex-wrap items-center gap-3">
            <div className="grow"><b>{c.nombre_cv}</b> {c.es_principal && <span className="rounded bg-green-100 px-2 text-xs text-green-800">Principal</span>}
              <div className="text-xs text-slate-500">{c.puesto_buscado ?? 'Sin puesto buscado'} · actualizado {fecha(c.actualizado_en)}</div></div>
            {!c.es_principal && <button className="btn-sec" onClick={() => ejecutar(async () => { await api.post(`/api/empleado/cvs/${c.id_cv}/principal`); await recargar(); })}>Hacer principal</button>}
            <Link className="btn" to={`/empleado/cvs/${c.id_cv}`}>Editar</Link>
          </li>
        ))}
        {q.data?.length === 0 && <li className="tarjeta text-sm">Aún no tienes CV. Crea el primero; será tu CV principal.</li>}
      </ul>
      <div className="tarjeta flex flex-wrap items-end gap-3">
        <div className="grow"><Campo etiqueta="Nombre del nuevo CV"><input className="campo" maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. CV de ventas" /></Campo></div>
        <button className="btn" disabled={ocupado || !nombre.trim()} onClick={crear}>Crear CV</button>
      </div>
    </div>
  );
}

type Cv = {
  id_cv: number; nombre_cv: string; puesto_buscado: string | null; sueldo_buscado: number | null; id_area_buscada: number | null; imagen_url: string | null;
  formaciones: any[]; experiencias: any[]; certificados: any[]; idiomas: any[]; habilidades: any[]; adjuntos: any[];
};

export function CvEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const cat = useCatalogos();
  const q = useQuery({ queryKey: ['cv', id], queryFn: () => api.get<Cv>(`/api/empleado/cvs/${id}`) });
  const habs = useQuery({ queryKey: ['habilidades'], queryFn: () => api.get<{ id_habilidad: number; nombre: string; id_tipo_habilidad: number }[]>('/api/habilidades') });
  const [cv, setCv] = useState<Cv | null>(null);
  const { error, ok, ocupado, ejecutar } = useAccion();
  useEffect(() => { if (q.data) setCv(q.data); }, [q.data]);
  if (!cv) return <Cargando />;
  const set = (k: keyof Cv, v: unknown) => setCv({ ...cv, [k]: v });
  const lista = (k: 'formaciones' | 'experiencias' | 'certificados' | 'idiomas' | 'habilidades', i: number, campo: string, v: unknown) =>
    set(k, cv[k].map((x, j) => (j === i ? { ...x, [campo]: v } : x)));
  const quitar = (k: 'formaciones' | 'experiencias' | 'certificados' | 'idiomas' | 'habilidades', i: number) => set(k, cv[k].filter((_, j) => j !== i));
  const num = (v: string) => (v === '' ? null : Number(v));

  const guardar = () => ejecutar(async () => {
    await api.put(`/api/empleado/cvs/${id}`, {
      nombre_cv: cv.nombre_cv, puesto_buscado: cv.puesto_buscado || null, sueldo_buscado: cv.sueldo_buscado, id_area_buscada: cv.id_area_buscada,
      formaciones: cv.formaciones.map((f) => ({ id_nivel_estudios: Number(f.id_nivel_estudios), carrera: f.carrera || null, lugar_estudio: f.lugar_estudio, fecha_inicio: f.fecha_inicio || null, fecha_fin: f.fecha_fin || null })),
      experiencias: cv.experiencias.map((x) => ({ puesto: x.puesto, empresa: x.empresa, fecha_inicio: x.fecha_inicio, fecha_fin: x.fecha_fin || null, logros: x.logros || null, actividades: x.actividades || null })),
      certificados: cv.certificados.map((c) => ({ tipo: c.tipo, nombre: c.nombre, institucion: c.institucion || null, fecha_obtencion: c.fecha_obtencion || null })),
      idiomas: cv.idiomas.map((i) => ({ id_idioma: Number(i.id_idioma), id_nivel_idioma: Number(i.id_nivel_idioma) })),
      habilidades: cv.habilidades.map((h) => ({ id_habilidad: Number(h.id_habilidad), nivel: h.nivel || null })),
    });
    await qc.invalidateQueries({ queryKey: ['cv', id] }); await qc.invalidateQueries({ queryKey: ['cvs'] });
  }, 'CV guardado.');

  // Tras subir un archivo solo se actualizan la foto y los adjuntos, para no perder lo que se está editando.
  const subir = (url: string, archivo?: File | null) => archivo && ejecutar(async () => {
    await api.upload(url, archivo);
    const nuevo = await api.get<Cv>(`/api/empleado/cvs/${id}`);
    setCv((c) => (c ? { ...c, imagen_url: nuevo.imagen_url, adjuntos: nuevo.adjuntos } : nuevo));
  }, 'Archivo cargado.');
  const quitarFoto = () => ejecutar(async () => { await api.del(`/api/empleado/cvs/${id}/imagen`); set('imagen_url', null); }, 'Foto quitada.');
  const borrar = () => ejecutar(async () => { await api.del(`/api/empleado/cvs/${id}`); await qc.invalidateQueries({ queryKey: ['cvs'] }); nav('/empleado/cvs'); });
  const vistaPrevia = () => ejecutar(async () => abrirBlob(await api.get<Blob>(`/api/empleado/cvs/${id}/pdf`)));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Editar CV</h1>
      {error && <Aviso>{error}</Aviso>}{ok && <Aviso tipo="ok">{ok}</Aviso>}
      <section className="tarjeta grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Nombre del CV"><input className="campo" maxLength={100} value={cv.nombre_cv} onChange={(e) => set('nombre_cv', e.target.value)} /></Campo>
        <Campo etiqueta="Puesto buscado"><input className="campo" maxLength={150} value={cv.puesto_buscado ?? ''} onChange={(e) => set('puesto_buscado', e.target.value)} /></Campo>
        <Campo etiqueta="Sueldo buscado (MXN)"><input className="campo" type="number" min={0} value={cv.sueldo_buscado ?? ''} onChange={(e) => set('sueldo_buscado', num(e.target.value))} /></Campo>
        <Campo etiqueta="Área buscada"><Select valor={cv.id_area_buscada} onChange={(v) => set('id_area_buscada', num(v))} opciones={cat.data?.areas} vacio="Sin especificar" /></Campo>
        <div className="sm:col-span-2">
          <span className="etiqueta">Foto (JPG o PNG, hasta 5 MB)</span>
          {cv.imagen_url && (
            <div className="mb-2 flex items-end gap-3">
              <img src={cv.imagen_url} alt="Foto del CV" className="h-24 w-24 rounded border border-slate-200 object-cover" />
              <button type="button" className="text-sm text-red-700" onClick={quitarFoto}>Quitar foto</button>
            </div>
          )}
          <input type="file" accept="image/jpeg,image/png" onChange={(e) => { subir(`/api/empleado/cvs/${id}/imagen`, e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      </section>

      <Seccion titulo="Experiencia laboral" agregar={() => set('experiencias', [...cv.experiencias, { puesto: '', empresa: '', fecha_inicio: '' }])}>
        {cv.experiencias.map((x, i) => (
          <Fila key={i} quitar={() => quitar('experiencias', i)}>
            <input className="campo" placeholder="Puesto" value={x.puesto} onChange={(e) => lista('experiencias', i, 'puesto', e.target.value)} />
            <input className="campo" placeholder="Empresa" value={x.empresa} onChange={(e) => lista('experiencias', i, 'empresa', e.target.value)} />
            <input className="campo" type="date" aria-label="Inicio" value={x.fecha_inicio ?? ''} onChange={(e) => lista('experiencias', i, 'fecha_inicio', e.target.value)} />
            <input className="campo" type="date" aria-label="Fin" value={x.fecha_fin ?? ''} onChange={(e) => lista('experiencias', i, 'fecha_fin', e.target.value)} />
            <textarea className="campo sm:col-span-2" placeholder="Actividades" value={x.actividades ?? ''} onChange={(e) => lista('experiencias', i, 'actividades', e.target.value)} />
            <textarea className="campo sm:col-span-2" placeholder="Logros" value={x.logros ?? ''} onChange={(e) => lista('experiencias', i, 'logros', e.target.value)} />
          </Fila>
        ))}
      </Seccion>

      <Seccion titulo="Formación académica" agregar={() => set('formaciones', [...cv.formaciones, { id_nivel_estudios: '', lugar_estudio: '' }])}>
        {cv.formaciones.map((x, i) => (
          <Fila key={i} quitar={() => quitar('formaciones', i)}>
            <Select valor={x.id_nivel_estudios} onChange={(v) => lista('formaciones', i, 'id_nivel_estudios', v)} opciones={cat.data?.niveles_estudios} vacio="Nivel" />
            <input className="campo" placeholder="Carrera" value={x.carrera ?? ''} onChange={(e) => lista('formaciones', i, 'carrera', e.target.value)} />
            <input className="campo" placeholder="Institución" value={x.lugar_estudio} onChange={(e) => lista('formaciones', i, 'lugar_estudio', e.target.value)} />
            <div className="flex gap-2"><input className="campo" type="date" aria-label="Inicio" value={x.fecha_inicio ?? ''} onChange={(e) => lista('formaciones', i, 'fecha_inicio', e.target.value)} /><input className="campo" type="date" aria-label="Fin" value={x.fecha_fin ?? ''} onChange={(e) => lista('formaciones', i, 'fecha_fin', e.target.value)} /></div>
          </Fila>
        ))}
      </Seccion>

      <Seccion titulo="Certificados y diplomados" agregar={() => set('certificados', [...cv.certificados, { tipo: 'Certificado', nombre: '' }])}>
        {cv.certificados.map((x, i) => (
          <Fila key={i} quitar={() => quitar('certificados', i)}>
            <select className="campo" value={x.tipo} onChange={(e) => lista('certificados', i, 'tipo', e.target.value)}><option>Certificado</option><option>Diplomado</option></select>
            <input className="campo" placeholder="Nombre" value={x.nombre} onChange={(e) => lista('certificados', i, 'nombre', e.target.value)} />
            <input className="campo" placeholder="Institución" value={x.institucion ?? ''} onChange={(e) => lista('certificados', i, 'institucion', e.target.value)} />
            <input className="campo" type="date" value={x.fecha_obtencion ?? ''} onChange={(e) => lista('certificados', i, 'fecha_obtencion', e.target.value)} />
          </Fila>
        ))}
      </Seccion>

      <Seccion titulo="Idiomas" agregar={() => set('idiomas', [...cv.idiomas, { id_idioma: '', id_nivel_idioma: '' }])}>
        {cv.idiomas.map((x, i) => (
          <Fila key={i} quitar={() => quitar('idiomas', i)}>
            <Select valor={x.id_idioma} onChange={(v) => lista('idiomas', i, 'id_idioma', v)} opciones={cat.data?.idiomas} vacio="Idioma" />
            <Select valor={x.id_nivel_idioma} onChange={(v) => lista('idiomas', i, 'id_nivel_idioma', v)} opciones={cat.data?.niveles_idioma} vacio="Nivel" />
          </Fila>
        ))}
      </Seccion>

      <Seccion titulo="Habilidades" agregar={() => set('habilidades', [...cv.habilidades, { id_habilidad: '', nivel: '' }])}>
        {cv.habilidades.map((x, i) => (
          <Fila key={i} quitar={() => quitar('habilidades', i)}>
            <select className="campo" value={x.id_habilidad} onChange={(e) => lista('habilidades', i, 'id_habilidad', e.target.value)}>
              <option value="">Habilidad</option>
              {habs.data?.map((h) => <option key={h.id_habilidad} value={h.id_habilidad}>{h.nombre} ({h.id_tipo_habilidad === 2 ? 'técnica' : 'blanda'})</option>)}
            </select>
            <input className="campo" placeholder="Nivel (texto libre)" maxLength={200} value={x.nivel ?? ''} onChange={(e) => lista('habilidades', i, 'nivel', e.target.value)} />
          </Fila>
        ))}
      </Seccion>

      <section className="tarjeta space-y-2">
        <h2 className="font-semibold">Archivos adjuntos (PDF, JPG o PNG, hasta 10 MB)</h2>
        <ul className="text-sm">
          {cv.adjuntos.map((a) => (
            <li key={a.id_adjunto} className="flex items-center gap-3">
              {String(a.tipo_mime).startsWith('image/') && <MiniaturaAdjunto id={a.id_adjunto} nombre={a.nombre_archivo} />}
              <button className="underline" onClick={() => ejecutar(async () => abrirBlob(await api.get<Blob>(`/api/empleado/adjuntos/${a.id_adjunto}`), a.nombre_archivo))}>{a.nombre_archivo}</button>
              <button className="text-red-700" onClick={() => ejecutar(async () => { await api.del(`/api/empleado/adjuntos/${a.id_adjunto}`); set('adjuntos', cv.adjuntos.filter((x) => x.id_adjunto !== a.id_adjunto)); })}>Quitar</button>
            </li>
          ))}
        </ul>
        <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => { subir(`/api/empleado/cvs/${id}/adjuntos`, e.target.files?.[0]); e.target.value = ''; }} />
      </section>

      <div className="flex flex-wrap gap-3">
        <button className="btn" disabled={ocupado} onClick={guardar}>Guardar CV</button>
        <button className="btn-sec" disabled={ocupado} onClick={vistaPrevia}>Vista previa en PDF</button>
        <button className="btn-pel" disabled={ocupado} onClick={() => { if (confirm('¿Eliminar este CV?')) borrar(); }}>Eliminar</button>
        <Link className="btn-sec" to="/empleado/cvs">Volver</Link>
      </div>
      <p className="text-xs text-slate-500">Guarda los cambios antes de generar la vista previa.</p>
    </div>
  );
}

function MiniaturaAdjunto({ id, nombre }: { id: number; nombre: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null;
    let vivo = true;
    api.get<Blob>(`/api/empleado/adjuntos/${id}`).then((b) => { if (vivo) { url = URL.createObjectURL(b); setSrc(url); } }).catch(() => {});
    return () => { vivo = false; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  return src ? <img src={src} alt={nombre} className="h-12 w-12 rounded border border-slate-200 object-cover" /> : <span className="h-12 w-12 rounded bg-slate-100" />;
}

function Seccion({ titulo, agregar, children }: { titulo: string; agregar: () => void; children: React.ReactNode }) {
  return (
    <section className="tarjeta space-y-3">
      <div className="flex items-center justify-between"><h2 className="font-semibold">{titulo}</h2><button type="button" className="btn-sec" onClick={agregar}>Agregar</button></div>
      {children}
    </section>
  );
}
function Fila({ quitar, children }: { quitar: () => void; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 rounded border border-slate-200 p-3 sm:grid-cols-2">{children}
      <button type="button" className="text-left text-sm text-red-700" onClick={quitar}>Quitar</button></div>
  );
}

type Post = { id_postulacion: number; id_vacante: number; puesto: string; empresa: string | null; id_estado_postulacion: number; estado: string; fecha_postulacion: string; estado_vacante: string };

export function MisPostulaciones() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['mis-post'], queryFn: () => api.get<Post[]>('/api/empleado/postulaciones') });
  const { error, ejecutar } = useAccion();
  if (q.isLoading) return <Cargando />;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Mis postulaciones</h1>
      {error && <Aviso>{error}</Aviso>}
      <p className="text-sm text-slate-600">Si te das de baja de un proceso, ya no podrás volver a postularte a esa vacante.</p>
      <ul className="space-y-2">
        {q.data?.map((p) => (
          <li key={p.id_postulacion} className="tarjeta flex flex-wrap items-center gap-3">
            <div className="grow"><Link className="font-semibold text-marca underline" to={`/vacantes/${p.id_vacante}`}>{p.puesto}</Link>
              <div className="text-xs text-slate-500">{p.empresa ?? 'Empresa confidencial'} · enviada {fecha(p.fecha_postulacion)}</div></div>
            <EstadoBadge estado={p.estado} />
            <button className="btn-sec" onClick={() => ejecutar(async () => abrirBlob(await api.get<Blob>(`/api/empleado/postulaciones/${p.id_postulacion}/cv`)))}>CV enviado</button>
            {(p.id_estado_postulacion === 1 || p.id_estado_postulacion === 2) &&
              <button className="btn-pel" onClick={() => { if (confirm('¿Darte de baja de este proceso? No se puede deshacer.')) ejecutar(async () => { await api.post(`/api/empleado/postulaciones/${p.id_postulacion}/baja`); await qc.invalidateQueries({ queryKey: ['mis-post'] }); }); }}>Darme de baja</button>}
          </li>
        ))}
        {q.data?.length === 0 && <li className="tarjeta text-sm">Todavía no te has postulado. <Link className="underline" to="/">Busca vacantes</Link>.</li>}
      </ul>
    </div>
  );
}

