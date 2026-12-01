import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import { ClienteAutocomplete } from '../components/ClienteAutocomplete';
import { fechaCertificadoHoy, useApp } from '../context/AppContext';
import { FIRMA_BASE64, LOGO_BASE64 } from '../data/assets';
import { DIRECTORIO_EMPRESAS } from '../data/lgcData';
import { descargarArchivoTexto, formatearPesosCol, limpiarNumero, numeroALetras } from '../lib/formatters';

export const LgcPazYSalvo: React.FC = () => {
  const { listaPysLgc, setListaPysLgc, agregarPysLgcEnHistorial, clientesDirectorio, toast } = useApp();

  const [empresa, setEmpresa] = useState('');
  const [nit, setNit] = useState('800141359');
  const [facturaId, setFacturaId] = useState('LC871');
  const [mes, setMes] = useState('OCTUBRE');
  const [fechaCert, setFechaCert] = useState(() => fechaCertificadoHoy());
  const [valorStr, setValorStr] = useState('7082900');

  const valNum = Math.round(limpiarNumero(valorStr));
  const letrasAuto = numeroALetras(valNum);

  const agregarManual = () => {
    if (!valNum || valNum <= 0) { toast('Ingresa un valor válido.', 'error'); return; }
    const empFinal = empresa.trim().toUpperCase() || clientesDirectorio[nit] || DIRECTORIO_EMPRESAS[nit] || 'ASOCIACION DE PADRES USUARIOS';
    const item = {
      fechaEmision: fechaCert.trim() || fechaCertificadoHoy(),
      nombreEmpresa: empFinal,
      nit: nit.trim() || '800141359',
      mes: mes.trim().toUpperCase() || 'OCTUBRE',
      sumaLetras: letrasAuto,
      facturaId: facturaId.trim().toUpperCase() || 'LC871',
      cantidad: '1',
      valorNumerico: valNum,
      valorFormatted: formatearPesosCol(valNum),
    };
    setListaPysLgc(prev => [item, ...prev]);
    agregarPysLgcEnHistorial(item);
    toast(`Paz y Salvo ${item.facturaId} agregado`, 'success');
  };

  const imprimir = () => {
    if (!listaPysLgc.length) { toast('Agrega al menos un Paz y Salvo.', 'warning'); return; }
    document.body.classList.remove('print-acap');
    window.print();
  };

  const exportarCsv = () => {
    if (!listaPysLgc.length) return;
    const header = 'PAZ Y SALVO;FECHA;NOMBRE ARCHIVO;NOMBRE EMPRESA;NIT;MES ESCRITO;SUMA EN LETRAS;PESOS M/TE;FACTURA;CANT;VALOR;TOTAL FACTURA';
    const rows = listaPysLgc.map(d => [
      'LGC', d.fechaEmision, `${d.facturaId} ${d.nit}`, d.nombreEmpresa, d.nit,
      d.mes, d.sumaLetras, d.valorFormatted, d.facturaId, d.cantidad, d.valorFormatted, d.valorFormatted,
    ].join(';'));
    descargarArchivoTexto([header, ...rows].join('\r\n'), `PazYSalvo_LGC_Lote_${listaPysLgc.length}.csv`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-5"
    >
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 m-0">Creador de Paz y Salvo — La Gran Cosecha</h1>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">Formato oficial tamaño carta con logo, firma de John Alexander Balaguera y conversión automática a letras.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={exportarCsv} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
              <Download className="w-4 h-4" /> Exportar CSV
            </button>
            <button type="button" onClick={imprimir} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer">
              <Printer className="w-4 h-4" /> Imprimir / Guardar PDF ({listaPysLgc.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Asociación / Cliente</label>
            <ClienteAutocomplete
              value={empresa}
              onChange={setEmpresa}
              onSelect={(n, nom) => { setNit(n); setEmpresa(nom); }}
            />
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
            <input type="text" value={facturaId} onChange={e => setFacturaId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold uppercase" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Mes</label>
            <input type="text" value={mes} onChange={e => setMes(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold uppercase" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Valor ($)</label>
            <input type="text" value={valorStr} onChange={e => setValorStr(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold" />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-3 items-center">
          <input type="text" value={fechaCert} onChange={e => setFechaCert(e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded-xl text-xs font-semibold" />
          <div className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 truncate">
            {letrasAuto}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setListaPysLgc([])} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold cursor-pointer">
              <Trash2 className="w-3.5 h-3.5" /> Limpiar
            </button>
            <button type="button" onClick={agregarManual} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
              <Plus className="w-4 h-4" /> Agregar Certificado
            </button>
          </div>
        </div>
      </div>

      {/* Vista Previa Carta */}
      {listaPysLgc.length > 0 && (
        <div className="bg-slate-200/80 p-6 rounded-2xl overflow-x-auto">
          <div id="printAreaLgc">
            {listaPysLgc.map((d, idx) => (
              <div key={idx} className="pys-sheet">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                  <div style={{ fontSize: 12, fontWeight: 'bold', lineHeight: 1.45, marginTop: 12 }}>
                    BOGOTA<br />{d.fechaEmision}
                  </div>
                  <img src={LOGO_BASE64} style={{ width: 155, height: 'auto' }} alt="Logo La Gran Cosecha" />
                </div>
                <div style={{ textAlign: 'center', fontSize: 14, fontWeight: 'bold', margin: '18px 0 22px' }}>PAZ Y SALVO</div>
                <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 'bold', lineHeight: 1.4, marginBottom: 28 }}>
                  {d.nombreEmpresa}<br />{d.nit}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 18 }}>
                  <span>Se encuentra a paz y salvo por todo concepto del mes</span>
                  <strong>{d.mes}</strong>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 10, fontSize: 12, marginBottom: 14 }}>
                  <span>La suma de:</span>
                  <strong>{d.sumaLetras}</strong>
                </div>
                <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 'bold', margin: '14px 0 22px' }}>
                  Pesos M/TE: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {d.valorFormatted}
                </div>
                <table style={{ width: 320, margin: '0 auto 30px', borderCollapse: 'collapse', fontSize: 11 }}>
                  <thead>
                    <tr>
                      <th style={{ border: '1px solid #000', padding: '4px 7px', background: '#d9d9d9', textAlign: 'left' }}>FACTURA</th>
                      <th style={{ border: '1px solid #000', padding: '4px 7px', background: '#d9d9d9', textAlign: 'center' }}>CANT</th>
                      <th style={{ border: '1px solid #000', padding: '4px 7px', background: '#d9d9d9', textAlign: 'right' }}>VALOR</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ border: '1px solid #000', padding: '4px 7px' }}>{d.facturaId}</td>
                      <td style={{ border: '1px solid #000', padding: '4px 7px', textAlign: 'center' }}>{d.cantidad}</td>
                      <td style={{ border: '1px solid #000', padding: '4px 7px', textAlign: 'right' }}>{d.valorFormatted}</td>
                    </tr>
                    <tr>
                      <td style={{ border: '1px solid #000', padding: '4px 7px' }}>AJUSTE FACTURA</td>
                      <td style={{ border: '1px solid #000', padding: '4px 7px' }} />
                      <td style={{ border: '1px solid #000', padding: '4px 7px', textAlign: 'right' }}>-</td>
                    </tr>
                    <tr><td style={{ border: '1px solid #000', height: 18 }} /><td style={{ border: '1px solid #000' }} /><td style={{ border: '1px solid #000' }} /></tr>
                    <tr><td style={{ border: '1px solid #000', height: 18 }} /><td style={{ border: '1px solid #000' }} /><td style={{ border: '1px solid #000' }} /></tr>
                    <tr>
                      <td colSpan={2} style={{ border: '1px solid #000', padding: '4px 7px', textAlign: 'right', fontWeight: 'bold' }}>TOTAL</td>
                      <td style={{ border: '1px solid #000', padding: '4px 7px', background: '#ffff00', fontWeight: 'bold', textAlign: 'right' }}>{d.valorFormatted}</td>
                    </tr>
                  </tbody>
                </table>
                <div style={{ fontSize: 12, margin: '28px 0 34px' }}>Suministro alimentario programa Bienestar Familiar.</div>
                <div style={{ marginTop: 36, fontSize: 12, lineHeight: 1.4 }}>
                  <div>Cordialmente,</div>
                  <img src={FIRMA_BASE64} style={{ width: 150, height: 'auto', display: 'block', margin: '6px 0 2px' }} alt="Firma Representante Legal" />
                  <div style={{ fontWeight: 'bold', marginTop: 4 }}>JOHN ALEXANDER BALAGUERA</div>
                  <div>CC 79,989,038</div>
                  <div>Representante Legal</div>
                  <div style={{ color: '#1d4ed8', textDecoration: 'underline' }}>elsurtidor_h.b@hotmail.com</div>
                  <div>calle 57sur # 18b 09</div>
                  <div>cel 320-3933494</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};
