import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import { ClienteAutocomplete } from '../components/ClienteAutocomplete';
import { fechaCertificadoHoy, useApp } from '../context/AppContext';
import { ACAP_FIRMA_BASE64, ACAP_LOGO_BASE64 } from '../data/assets';
import { DIRECTORIO_EMPRESAS } from '../data/lgcData';
import { descargarArchivoTexto, formatearNumeroPysAcap, limpiarNumero, numeroALetrasAcap } from '../lib/formatters';

export const AcapPazYSalvo: React.FC = () => {
  const { listaPysAcap, setListaPysAcap, agregarPysAcapEnHistorial, clientesDirectorio, toast } = useApp();

  const [empresa, setEmpresa] = useState('');
  const [nit, setNit] = useState('900244596');
  const [facturaId, setFacturaId] = useState('AC101');
  const [mes, setMes] = useState('NOVIEMBRE');
  const [anio, setAnio] = useState('2026');
  const [fechaCert, setFechaCert] = useState(() => fechaCertificadoHoy());
  const [valorStr, setValorStr] = useState('5226900');

  const valNum = Math.round(limpiarNumero(valorStr));
  const letrasAuto = numeroALetrasAcap(valNum);

  const agregar = () => {
    if (!valNum || valNum <= 0) { toast('Ingresa un valor válido.', 'error'); return; }
    const empFinal = empresa.trim().toUpperCase() || clientesDirectorio[nit] || DIRECTORIO_EMPRESAS[nit] || `TERCERO NIT ${nit}`;
    const item = {
      fechaEmision: fechaCert.trim() || fechaCertificadoHoy(),
      nitEmisor: '9001499932-1',
      nombreEmpresa: empFinal,
      nit: nit.trim() || '900244596',
      facturaId: facturaId.trim().toUpperCase() || 'AC101',
      mes: mes.trim().toUpperCase() || 'NOVIEMBRE',
      anio: anio.trim() || '2026',
      valorNum: valNum,
      valorFormatted: formatearNumeroPysAcap(valNum),
      sumaLetras: letrasAuto,
    };
    setListaPysAcap(prev => [item, ...prev]);
    agregarPysAcapEnHistorial(item);
    toast(`Paz y Salvo ACAP ${item.facturaId} agregado`, 'success');
  };

  const imprimir = () => {
    if (!listaPysAcap.length) { toast('Agrega al menos un certificado Paz y Salvo ACAP.', 'warning'); return; }
    document.body.classList.add('print-acap');
    const cleanup = () => document.body.classList.remove('print-acap');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
    setTimeout(cleanup, 1500);
  };

  const exportarCsv = () => {
    if (!listaPysAcap.length) return;
    const header = 'EMISOR;FECHA;FACTURA;ASOCIACION;NIT;MES;ANIO;VALOR;SUMA_EN_LETRAS';
    const rows = listaPysAcap.map(d => ['ACAP', d.fechaEmision, d.facturaId, d.nombreEmpresa, d.nit, d.mes, d.anio, d.valorFormatted, d.sumaLetras].join(';'));
    descargarArchivoTexto([header, ...rows].join('\r\n'), `PazYSalvo_ACAP_Lote_${listaPysAcap.length}.csv`);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="bg-white rounded-2xl border border-teal-200/80 p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 m-0">🥦 Paz y Salvo ACAP (Formato Oficial)</h1>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">Emisor: ACAP (NIT 9001499932-1) · Firma: ANGIE DANIELA BALAGUERA VACCA.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={exportarCsv} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
              <Download className="w-4 h-4" /> CSV
            </button>
            <button type="button" onClick={imprimir} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer">
              <Printer className="w-4 h-4" /> Imprimir / PDF ({listaPysAcap.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Asociación</label>
            <ClienteAutocomplete value={empresa} onChange={setEmpresa} onSelect={(n, nom) => { setNit(n); setEmpresa(nom); }} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">NIT</label>
            <input
              type="text"
              value={nit}
              onChange={e => {
                const v = e.target.value;
                setNit(v);
                const digits = v.trim().replace(/[^0-9]/g, '');
                const encontrado = clientesDirectorio[digits];
                if (encontrado) setEmpresa(encontrado);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">No. Factura</label>
            <input type="text" value={facturaId} onChange={e => setFacturaId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Mes / Año</label>
            <div className="flex gap-1">
              <input type="text" value={mes} onChange={e => setMes(e.target.value)} className="w-2/3 px-2 py-2 border border-slate-300 rounded-xl text-xs font-bold uppercase" />
              <input type="text" value={anio} onChange={e => setAnio(e.target.value)} className="w-1/3 px-2 py-2 border border-slate-300 rounded-xl text-xs font-bold" />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Valor ($)</label>
            <input type="text" value={valorStr} onChange={e => setValorStr(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold" />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-3 items-center">
          <input type="text" value={fechaCert} onChange={e => setFechaCert(e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded-xl text-xs font-semibold" />
          <div className="px-3 py-1.5 bg-teal-50/50 border border-teal-100 rounded-xl text-xs font-bold text-teal-900 truncate">{letrasAuto}</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setListaPysAcap([])} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-bold cursor-pointer"><Trash2 className="w-3.5 h-3.5" /> Limpiar</button>
            <button type="button" onClick={agregar} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"><Plus className="w-4 h-4" /> Agregar Certificado</button>
          </div>
        </div>
      </div>

      {listaPysAcap.length > 0 && (
        <div className="bg-slate-200/80 p-6 rounded-2xl overflow-x-auto">
          <div id="printAreaAcap">
            {listaPysAcap.map((d, idx) => (
              <div key={idx} className="pys-sheet">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                  <div style={{ fontSize: 12, fontWeight: 'bold', lineHeight: 1.45, marginTop: 12 }}>BOGOTA<br />{d.fechaEmision}</div>
                  <img src={ACAP_LOGO_BASE64} style={{ width: 175, height: 'auto' }} alt="Logo ACAP" />
                </div>
                <div style={{ textAlign: 'center', fontSize: 13.5, fontWeight: 'bold', margin: '10px 0 22px', letterSpacing: 0.3 }}>PAZ Y SALVO</div>
                <div style={{ fontSize: 11.5, lineHeight: 1.5, marginBottom: 22 }}>
                  LA ASOCIACION CAMPESINA DE AGRICULTORES Y PRODUCTORES (ACAP), CON NIT {d.nitEmisor} realizamos despachos de alimentos Agrícolas (Frutas, Verdura y Hortalizas) &nbsp; en el Departamento de Cundinamarca.
                </div>
                <div style={{ fontSize: 11.5, lineHeight: 1.55, marginBottom: 18 }}>
                  <div>ACAP, certifica que la Asociación:</div>
                  <div style={{ fontWeight: 'bold', textTransform: 'uppercase' }}>{d.nombreEmpresa}</div>
                  <div style={{ fontWeight: 'bold' }}>NIT &nbsp; {d.nit}</div>
                </div>
                <div style={{ fontSize: 11.5, marginBottom: 14 }}>Se encuentra al dia con los pagos de las siguientes facturas:</div>
                <div style={{ display: 'grid', gridTemplateColumns: '112px 72px 238px 54px 36px 50px', gap: 6, alignItems: 'center', fontSize: 11.5, marginBottom: 14 }}>
                  <strong>Factura Numero:</strong>
                  <strong style={{ textAlign: 'center' }}>{d.facturaId}</strong>
                  <span>Correspondiente al suministro del mes de</span>
                  <strong style={{ textAlign: 'center' }}>{d.mes}</strong>
                  <span>del</span>
                  <strong>{d.anio}</strong>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '112px 18px 115px 1fr', gap: 6, alignItems: 'center', fontSize: 11.5, marginBottom: 10 }}>
                  <strong style={{ textAlign: 'right', paddingRight: 10 }}>Valor</strong>
                  <strong>$</strong>
                  <strong style={{ textAlign: 'right' }}>{d.valorFormatted}</strong>
                  <span />
                </div>
                <div style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 'bold', margin: '10px 0 42px' }}>{d.sumaLetras}</div>
                <div style={{ marginTop: 18, fontSize: 11.5, lineHeight: 1.4 }}>
                  <img src={ACAP_FIRMA_BASE64} style={{ width: 170, height: 'auto', display: 'block', marginBottom: 4 }} alt="Firma Representante Legal ACAP" />
                  <div style={{ fontWeight: 'bold', fontSize: 11.5 }}>ANGIE DANIELA BALAGUERA VACCA</div>
                  <div style={{ fontWeight: 'bold', fontSize: 11.5 }}>Representante Legal</div>
                  <div style={{ fontWeight: 'bold', fontSize: 11.5 }}>Cel 314- 7902477</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};
