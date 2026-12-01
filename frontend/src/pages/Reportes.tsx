import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { abrirBlob, api, qs } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Aviso, Cargando, useAccion } from '../components/ui';

const POR_ROL: Record<string, [string, string][]> = {
  EMPLEADOR: [['REP-001', 'Vacantes'], ['REP-002', 'Postulaciones por vacante'], ['REP-003', 'Candidatos en proceso']],
  EMPLEADO: [['REP-004', 'Mis postulaciones']],
  ADMIN: [['REP-005', 'Empleadores pendientes'], ['REP-006', 'Actividad general']],
};
const BASE: Record<string, string> = { EMPLEADO: '/api/empleado/reportes', EMPLEADOR: '/api/empleador/reportes', ADMIN: '/api/admin/reportes' };

export default function Reportes() {
  const { usuario } = useAuth();
  const rol = usuario!.rol;
  const [cod, setCod] = useState(POR_ROL[rol][0][0]);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const url = `${BASE[rol]}/${cod}`;
  const params = cod === 'REP-006' ? { desde, hasta } : {};
  const q = useQuery({ queryKey: ['rep', cod, desde, hasta], queryFn: () => api.get<{ titulo: string; filas: Record<string, unknown>[] }>(url + qs(params)) });
  const { error, ejecutar } = useAccion();
  const cols = q.data?.filas[0] ? Object.keys(q.data.filas[0]) : [];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reportes</h1>
      <div className="flex flex-wrap items-end gap-3">
        <select className="campo max-w-xs" value={cod} onChange={(e) => setCod(e.target.value)}>{POR_ROL[rol].map(([c, t]) => <option key={c} value={c}>{c} · {t}</option>)}</select>
        {cod === 'REP-006' && <><input type="date" className="campo max-w-[170px]" value={desde} onChange={(e) => setDesde(e.target.value)} aria-label="Desde" /><input type="date" className="campo max-w-[170px]" value={hasta} onChange={(e) => setHasta(e.target.value)} aria-label="Hasta" /></>}
        <button className="btn" onClick={() => ejecutar(async () => abrirBlob(await api.get<Blob>(url + qs({ ...params, formato: 'pdf' })), `${cod}.pdf`))}>Exportar PDF</button>
      </div>
      {error && <Aviso>{error}</Aviso>}
      {q.isLoading ? <Cargando /> : (
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="bg-marca-claro"><tr>{cols.map((c) => <th key={c} className="p-2">{c}</th>)}</tr></thead>
          <tbody>{q.data?.filas.map((f, i) => <tr key={i} className="border-b">{cols.map((c) => <td key={c} className="p-2">{String(f[c] ?? '')}</td>)}</tr>)}</tbody></table>
          {q.data?.filas.length === 0 && <p className="p-3 text-sm">Sin resultados.</p>}</div>
      )}
    </div>
  );
}
