import React, { useMemo } from 'react';
import { Building2, Calendar, FileCheck2, FileSpreadsheet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatearPesosCol } from '../lib/formatters';

interface Props {
  empresa: 'lgc' | 'acap';
}

export const ResumenMensualBar: React.FC<Props> = ({ empresa }) => {
  const { historialLgc, historialAcap, mostrarVista } = useApp();

  const stats = useMemo(() => {
    const mesPrefix = new Date().toISOString().slice(0, 7);
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const ahora = new Date();
    const mesNombre = `${meses[ahora.getMonth()]} ${ahora.getFullYear()}`;

    if (empresa === 'acap') {
      const facturasHist = historialAcap.filter(h => h.tipo === 'FACTURA SIIGO');
      const facturasMes = facturasHist.filter(h => (h.fecha || '').startsWith(mesPrefix));
      const pysMes = historialAcap.filter(h => h.tipo === 'PAZ Y SALVO ACAP' && (h.fecha || '').startsWith(mesPrefix));
      const totalMes = facturasMes.reduce((s, h) => s + (Number(h.total) || 0), 0);
      const nitsUnicos = new Set(facturasMes.map(h => h.nit).filter(Boolean)).size;
      return { mesNombre, totalMes, cantFacMes: facturasMes.length, cantFacHist: facturasHist.length, cantPysMes: pysMes.length, nitsUnicos };
    }

    const facturasHist = historialLgc.filter(h => h.tipo === 'FACTURA');
    const facturasMes = facturasHist.filter(h => (h.fecha || '').startsWith(mesPrefix));
    const pysMes = historialLgc.filter(h => h.tipo === 'PAZ Y SALVO' && (h.fecha || '').startsWith(mesPrefix));
    const totalMes = facturasMes.reduce((s, h) => s + (Number(h.total) || 0), 0);
    const nitsUnicos = new Set(facturasMes.map(h => h.nit).filter(Boolean)).size;
    return { mesNombre, totalMes, cantFacMes: facturasMes.length, cantFacHist: facturasHist.length, cantPysMes: pysMes.length, nitsUnicos };
  }, [empresa, historialLgc, historialAcap]);

  const esAcap = empresa === 'acap';
  const irHistorial = () => mostrarVista(esAcap ? 'acap-historial' : 'historial');

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs flex items-center gap-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${esAcap ? 'bg-teal-50 text-teal-700' : 'bg-emerald-50 text-emerald-700'}`}>
          <Calendar className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 truncate">Facturado {stats.mesNombre}</div>
          <div className={`text-sm sm:text-base font-black truncate ${esAcap ? 'text-teal-800' : 'text-emerald-800'}`}>
            {formatearPesosCol(stats.totalMes)}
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
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 truncate">Facturas del Mes</div>
          <div className="text-sm sm:text-base font-black text-slate-900">
            {stats.cantFacMes} <span className="text-[11px] font-semibold text-slate-500">({stats.cantFacHist} hist.)</span>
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
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 truncate">Paz y Salvos Mes</div>
          <div className="text-sm sm:text-base font-black text-slate-900">{stats.cantPysMes} emitidos</div>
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
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 truncate">NITs Facturados Mes</div>
          <div className="text-sm sm:text-base font-black text-slate-900">{stats.nitsUnicos} clientes</div>
        </div>
      </button>
    </div>
  );
};
