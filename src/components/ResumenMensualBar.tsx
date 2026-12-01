import React, { useMemo, useState } from 'react';
import { Building2, Calendar, FileCheck2, FileSpreadsheet } from 'lucide-react';
import { hoyLocalIso, useApp } from '../context/AppContext';
import { formatearPesosCol } from '../lib/formatters';

interface Props {
  empresa: 'lgc' | 'acap';
}

const MESES_NOMBRE = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function extraerMesYYYYMM(fechaRaw?: string): string {
  const s = String(fechaRaw || '').trim();
  const iso = s.match(/^(\d{4})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}`;
  const latam = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (latam) return `${latam[3]}-${latam[2].padStart(2, '0')}`;
  return '';
}

function etiquetaMes(ym: string): string {
  if (ym === 'TODOS') return 'Todo el historial';
  const m = ym.match(/^(\d{4})-(\d{2})$/);
  if (!m) return ym;
  const idx = parseInt(m[2], 10) - 1;
  return `${MESES_NOMBRE[idx] || m[2]} ${m[1]}`;
}

export const ResumenMensualBar: React.FC<Props> = ({ empresa }) => {
  const { historialLgc, historialAcap, mostrarVista } = useApp();
  const mesActual = hoyLocalIso().slice(0, 7);
  const [periodo, setPeriodo] = useState<string>(mesActual);

  const mesesDisponibles = useMemo(() => {
    const set = new Set<string>([mesActual]);
    const lista = empresa === 'acap' ? historialAcap : historialLgc;
    lista.forEach(h => {
      const ym = extraerMesYYYYMM(h.fecha);
      if (ym) set.add(ym);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [empresa, historialLgc, historialAcap, mesActual]);

  const stats = useMemo(() => {
    const coincidePeriodo = (fecha?: string) => periodo === 'TODOS' || extraerMesYYYYMM(fecha) === periodo;

    if (empresa === 'acap') {
      const facturasHist = historialAcap.filter(h => h.tipo === 'FACTURA SIIGO');
      const pysHist = historialAcap.filter(h => h.tipo === 'PAZ Y SALVO ACAP');
      const facturasFiltro = facturasHist.filter(h => coincidePeriodo(h.fecha));
      const pysFiltro = pysHist.filter(h => coincidePeriodo(h.fecha));
      const totalFiltro = facturasFiltro.reduce((s, h) => s + (Number(h.total) || 0), 0);
      const nitsUnicos = new Set(facturasFiltro.map(h => h.nit).filter(Boolean)).size;
      return {
        totalFiltro,
        cantFac: facturasFiltro.length,
        cantFacHist: facturasHist.length,
        cantPys: pysFiltro.length,
        cantPysHist: pysHist.length,
        nitsUnicos,
      };
    }

    const facturasHist = historialLgc.filter(h => h.tipo === 'FACTURA');
    const pysHist = historialLgc.filter(h => h.tipo === 'PAZ Y SALVO');
    const facturasFiltro = facturasHist.filter(h => coincidePeriodo(h.fecha));
    const pysFiltro = pysHist.filter(h => coincidePeriodo(h.fecha));
    const totalFiltro = facturasFiltro.reduce((s, h) => s + (Number(h.total) || 0), 0);
    const nitsUnicos = new Set(facturasFiltro.map(h => h.nit).filter(Boolean)).size;
    return {
      totalFiltro,
      cantFac: facturasFiltro.length,
      cantFacHist: facturasHist.length,
      cantPys: pysFiltro.length,
      cantPysHist: pysHist.length,
      nitsUnicos,
    };
  }, [empresa, historialLgc, historialAcap, periodo]);

  const esAcap = empresa === 'acap';
  const irHistorial = () => mostrarVista(esAcap ? 'acap-historial' : 'historial');

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
          Resumen en tiempo real del historial
        </span>
        <select
          value={periodo}
          onChange={e => setPeriodo(e.target.value)}
          className="px-2.5 py-1 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 cursor-pointer"
        >
          {mesesDisponibles.map(ym => (
            <option key={ym} value={ym}>
              {etiquetaMes(ym)}{ym === mesActual ? ' (Actual)' : ''}
            </option>
          ))}
          <option value="TODOS">Todo el historial ({stats.cantFacHist + stats.cantPysHist})</option>
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${esAcap ? 'bg-teal-50 text-teal-700' : 'bg-emerald-50 text-emerald-700'}`}>
            <Calendar className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 truncate">
              Facturado · {etiquetaMes(periodo)}
            </div>
            <div className={`text-sm sm:text-base font-black truncate ${esAcap ? 'text-teal-800' : 'text-emerald-800'}`}>
              {formatearPesosCol(stats.totalFiltro)}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={irHistorial}
          className="text-left bg-white hover:bg-slate-50 rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center gap-3 cursor-pointer transition"
        >
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 truncate">Facturas ({etiquetaMes(periodo)})</div>
            <div className="text-sm sm:text-base font-black text-slate-900">
              {stats.cantFac} <span className="text-[11px] font-semibold text-slate-500">({stats.cantFacHist} hist.)</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => mostrarVista(esAcap ? 'acap-pazysalvo' : 'pazysalvo')}
          className="text-left bg-white hover:bg-slate-50 rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center gap-3 cursor-pointer transition"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 truncate">Paz y Salvos</div>
            <div className="text-sm sm:text-base font-black text-slate-900">
              {stats.cantPys} <span className="text-[11px] font-semibold text-slate-500">({stats.cantPysHist} hist.)</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={irHistorial}
          className="text-left bg-white hover:bg-slate-50 rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center gap-3 cursor-pointer transition"
        >
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 truncate">NITs del Período</div>
            <div className="text-sm sm:text-base font-black text-slate-900">{stats.nitsUnicos} clientes</div>
          </div>
        </button>
      </div>
    </div>
  );
};
