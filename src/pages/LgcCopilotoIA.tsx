import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, KeyRound, Plug, Send, Sparkles, X } from 'lucide-react';
import { fechaCertificadoHoy, useApp } from '../context/AppContext';
import { construirFacturaProporcional, cuadrarRefrigeriosSinBarrera, FacturaLgc } from '../lib/facturatech';
import {
  buscarPrecioHistoricoFamis,
  calcularTotalItems,
  detectarUnidad,
  fmtCOP,
  formatearNumeroPysAcap,
  formatearPesosCol,
  limpiarDesc,
  limpiarNumero,
  normalizarIvaTarifa,
  numeroALetras,
  numeroALetrasAcap,
  obtenerPrefijo,
} from '../lib/formatters';
import { construirFacturaAcap, FacturaAcap } from '../lib/siigo';

interface ChatMsg {
  id: number;
  role: 'user' | 'bot';
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const LgcCopilotoIA: React.FC<{ modo?: 'lgc' | 'acap'; compact?: boolean; onClose?: () => void }> = ({
  modo = 'lgc',
  compact = false,
  onClose,
}) => {
  const {
    clientesDirectorio,
    directorioLgc,
    setFacturasLgc,
    guardarFacturaLgcEnHistorial,
    setListaPysLgc,
    configSiigo,
    facturasAcap,
    setFacturasAcap,
    directorioAcap,
    guardarFacturaAcapEnHistorial,
    setListaPysAcap,
    mostrarVista,
    toast,
  } = useApp();

  const esAcap = modo === 'acap';
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('lgc_gemini_key') || '');
  const [mostrarKey, setMostrarKey] = useState(() => !localStorage.getItem('lgc_gemini_key'));
  const [modeloActivo, setModeloActivo] = useState('Auto-modelo');
  const [chatInput, setChatInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [scanningImg, setScanningImg] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>(() => [
    {
      id: 1,
      role: 'bot',
      text: esAcap
        ? '🥦 ¡Hola! Soy tu Copiloto IA para ACAP (Siigo). Sube una foto de pedido Fruver / RPP Funza / Refrigerios o pídeme crear facturas Siigo y Paz y Salvo ACAP.'
        : '👋 ¡Hola! Soy tu Copiloto IA con Gemini. Pega una foto de WhatsApp/tabla de refrigerios o pídeme generar facturas proporcionales o certificados Paz y Salvo LGC.',
    },
  ]);

  const guardarKey = (v: string) => {
    setApiKey(v);
    localStorage.setItem('lgc_gemini_key', v.trim());
  };

  const llamarGemini = async (parts: unknown[]) => {
    const key = apiKey.trim();
    if (!key) throw new Error('Configura primero tu API Key gratuita de Gemini (aistudio.google.com).');

    const endpoints = [
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent',
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent',
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro-latest:generateContent',
    ];

    let lastErr = '';
    for (const ep of endpoints) {
      const r = await fetch(`${ep}?key=${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });
      if (r.ok) {
        const data = await r.json();
        const m = ep.match(/models\/([^/:]+)/);
        if (m) setModeloActivo(m[1]);
        return data;
      }
      const errJson = await r.json().catch(() => ({}));
      lastErr = errJson.error?.message || `HTTP ${r.status}`;
      if (r.status === 401 || r.status === 403 || /API_KEY_INVALID/i.test(lastErr)) {
        throw new Error(`API Key inválida o sin permisos (${lastErr}).`);
      }
    }
    throw new Error(`No respondió Gemini: ${lastErr}`);
  };

  const limpiarJson = (raw: string) =>
    String(raw || '{}').replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim() || '{}';

  const probarConexion = async () => {
    try {
      setThinking(true);
      await llamarGemini([{ text: 'Responde {"ok":true}' }]);
      toast('Conexión exitosa con Gemini', 'success');
      setMessages(prev => [...prev, { id: Date.now(), role: 'bot', text: `✅ Conexión exitosa con Gemini (${modeloActivo}).` }]);
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : 'Error', 'error');
    } finally {
      setThinking(false);
    }
  };

  const procesarImagen = async (file: File | null | undefined) => {
    if (!file || !file.type.startsWith('image/')) { toast('Selecciona una imagen válida.', 'error'); return; }
    try {
      setScanningImg(true);
      const base64 = await new Promise<string>((res, rej) => {
        const rd = new FileReader();
        rd.onload = () => res(String(rd.result).split(',')[1]);
        rd.onerror = rej;
        rd.readAsDataURL(file);
      });

      const promptVision = esAcap
        ? `Eres un extractor experto de pedidos Fruver, RPP y Refrigerios para ACAP (Siigo Colombia).
Directorio (NIT -> Nombre): ${JSON.stringify(clientesDirectorio)}.
Responde ÚNICAMENTE JSON válido:
{ "cliente": "...", "nit": "800136100", "observaciones": "...", "granTotal": 5226900, "items": [{ "descripcion": "Banano común", "unidad": "KGM", "cantidad": 10, "valorUnitario": 3900, "ivaPct": 0 }] }`
        : `Eres un experto extractor de tablas de facturación de alimentos e ICBF para La Gran Cosecha.
Directorio de empresas (NIT -> Nombre): ${JSON.stringify(clientesDirectorio)}.
Responde ÚNICAMENTE en JSON válido:
{ "cliente": "...", "nit": "900244596", "contrato": "...", "granTotal": 173537, "items": [{ "descripcion": "...", "unidad": "94", "cantidad": 16, "valorUnitario": 0, "ivaPct": 0 }] }`;

      const data = await llamarGemini([
        { text: promptVision },
        { inline_data: { mime_type: file.type || 'image/png', data: base64 } },
      ]);

      const parsed = JSON.parse(limpiarJson(data.candidates?.[0]?.content?.parts?.[0]?.text || '{}'));
      if (!Array.isArray(parsed.items) || !parsed.items.length) throw new Error('No se detectaron ítems en la imagen.');

      const nitFinal = String(parsed.nit || (esAcap ? '800136100' : '900244596')).replace(/[^0-9]/g, '') || '900244596';
      const nombreFinal = parsed.cliente || clientesDirectorio[nitFinal] || `CLIENTE NIT ${nitFinal}`;
      const granTotal = typeof parsed.granTotal === 'string' ? limpiarNumero(parsed.granTotal) : (Number(parsed.granTotal) || 0);

      if (esAcap) {
        const itemsAcap = parsed.items.map((it: Record<string, unknown>) => {
          const desc = String(it.descripcion || 'Producto').trim();
          const ref = directorioAcap.find(p => p.descripcion.toLowerCase().includes(desc.toLowerCase()));
          return {
            activo: true,
            codigoProd: ref?.codigoProd || configSiigo.codProducto,
            prefijo: obtenerPrefijo(desc),
            descripcion: ref ? ref.descripcion : desc,
            unidad: 'KGM',
            cantidad: Math.max(1, Number(it.cantidad) || 1),
            valorUnitario: Math.max(0, Number(it.valorUnitario) || ref?.valorUnitario || 4000),
            ivaPct: normalizarIvaTarifa(it.ivaPct ?? ref?.ivaPct ?? 0),
          };
        });
        const maxC = facturasAcap.reduce((m, f) => Math.max(m, f.consecutivo || 0), configSiigo.consecutivoIni - 1);
        const facAcap: FacturaAcap = {
          id: Date.now() + Math.random(),
          consecutivo: maxC + 1,
          nit: nitFinal,
          cliente: nombreFinal,
          tipoCanasta: 'fruver_46',
          granTotalExcel: granTotal || calcularTotalItems(itemsAcap),
          observaciones: String(parsed.observaciones || `IA VISION ACAP (${file.name})`),
          items: itemsAcap,
        };
        setFacturasAcap(prev => [...prev, facAcap]);
        guardarFacturaAcapEnHistorial(facAcap);
        toast(`Imagen procesada en ACAP Siigo (${itemsAcap.length} ítems)`, 'success');
        mostrarVista('acap');
        return;
      }

      const contraNorm = String(parsed.contrato || '').toUpperCase();
      const esRefri = contraNorm.includes('REFRI') || contraNorm.includes('MADRE') || (granTotal > 0 && granTotal < 1000000 && parsed.items.length >= 10);

      const items = parsed.items.map((it: Record<string, unknown>) => {
        const desc = limpiarDesc(String(it.descripcion || 'PRODUCTO'));
        const hist = buscarPrecioHistoricoFamis(desc, directorioLgc);
        let vu = Number(it.valorUnitario) || 0;
        let iva = normalizarIvaTarifa(it.ivaPct || 0);
        let und = String(it.unidad || detectarUnidad(desc));
        let pref = obtenerPrefijo(desc);
        const vuSospechoso = vu <= 0 || isNaN(vu) || (granTotal > 0 && Math.abs(vu - granTotal) < 5) || (esRefri && vu > 10000);
        if (hist) {
          if (vuSospechoso || esRefri) vu = hist.vu;
          if (iva === 0 && hist.iva > 0) iva = hist.iva;
          if (und === '94' || !und || esRefri) und = hist.und;
          if (hist.pref) pref = hist.pref;
        } else if (esRefri && vuSospechoso) {
          vu = 500;
        }
        return { activo: true, prefijo: pref, descripcion: desc, unidad: und, cantidad: Number(it.cantidad) || 1, valorUnitario: Math.round(vu * 100) / 100, ivaPct: iva };
      });

      if (esRefri && granTotal > 0) cuadrarRefrigeriosSinBarrera(items, granTotal);
      const fac: FacturaLgc = {
        id: Date.now() + Math.random(),
        fechaCreacion: new Date().toISOString().slice(0, 10),
        origen: `📸 Captura IA (${file.name})`,
        cliente: nombreFinal,
        nit: nitFinal,
        contrato: parsed.contrato || `FACTURA ${nombreFinal}`,
        granTotalExcel: granTotal || calcularTotalItems(items),
        tipoCanasta: esRefri ? 'refrigerios_sin_barrera' : 'ia_vision',
        items,
      };
      setFacturasLgc(prev => [...prev, fac]);
      guardarFacturaLgcEnHistorial(fac);
      toast(`Imagen procesada: ${items.length} ítems (${fmtCOP(calcularTotalItems(items))})`, 'success');
      mostrarVista('facturas');
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : 'Error escaneando imagen', 'error');
    } finally {
      setScanningImg(false);
    }
  };

  const enviarMensaje = async () => {
    const prompt = chatInput.trim();
    if (!prompt) return;
    setChatInput('');
    setMessages(prev => [...prev, { id: Date.now(), role: 'user', text: prompt }]);
    setThinking(true);
    try {
      const sistema = esAcap
        ? `Eres el asistente contable de ACAP (Siigo Colombia, Fruver, RPP Funza y Refrigerios Funza).
Directorio: ${JSON.stringify(clientesDirectorio)}.
Responde SIEMPRE JSON:
{
  "respuesta": "mensaje amable en español",
  "facturasAcap": [{ "nit": "800136100", "valorTotal": 5226900, "tipoCanasta": "fruver_46", "observaciones": "ACAP FRUVER" }],
  "pazYSalvosAcap": [{ "nit": "800136100", "nombreEmpresa": "...", "facturaId": "AC101", "mes": "NOVIEMBRE", "anio": "2026", "valor": 5226900 }]
}`
        : `Eres el asistente contable de LGC (John Alexander Balaguera).
Directorio: ${JSON.stringify(clientesDirectorio)}.
Responde SIEMPRE JSON:
{
  "respuesta": "mensaje amable en español",
  "facturasProporcionales": [{ "nit": "900244596", "valorTotal": 25000000, "contrato": "..." }],
  "pazYSalvos": [{ "nit": "900244596", "nombreEmpresa": "...", "facturaId": "LC880", "mes": "OCTUBRE", "valor": 25000000 }]
}`;

      const data = await llamarGemini([{ text: `${sistema}\n\nSolicitud:\n${prompt}` }]);
      const parsed = JSON.parse(limpiarJson(data.candidates?.[0]?.content?.parts?.[0]?.text || '{}'));
      let actionLabel = '';
      let onAction: (() => void) | undefined;

      if (esAcap) {
        if (Array.isArray(parsed.facturasAcap) && parsed.facturasAcap.length) {
          let nextC = facturasAcap.reduce((m, f) => Math.max(m, f.consecutivo || 0), configSiigo.consecutivoIni - 1) + 1;
          const nuevas = parsed.facturasAcap.map((fp: Record<string, unknown>) => {
            const nitFp = String(fp.nit || '800136100').replace(/[^0-9]/g, '') || '800136100';
            return construirFacturaAcap(
              nitFp,
              Number(fp.valorTotal) || 5226900,
              String(fp.observaciones || 'ACAP IA'),
              String(fp.tipoCanasta || 'fruver_46'),
              nextC++,
              configSiigo,
              directorioAcap,
              clientesDirectorio[nitFp]
            );
          });
          nuevas.forEach(guardarFacturaAcapEnHistorial);
          setFacturasAcap(prev => [...prev, ...nuevas]);
          actionLabel = `Ver ${nuevas.length} Factura(s) ACAP`;
          onAction = () => { mostrarVista('acap'); onClose?.(); };
        }
        if (Array.isArray(parsed.pazYSalvosAcap) && parsed.pazYSalvosAcap.length) {
          const nuevosPys = parsed.pazYSalvosAcap.map((p: Record<string, unknown>) => {
            const v = Math.round(Number(p.valor) || 0);
            const nitP = String(p.nit || '').replace(/[^0-9]/g, '');
            return {
              fechaEmision: fechaCertificadoHoy(),
              nitEmisor: '9001499932-1',
              nombreEmpresa: String(p.nombreEmpresa || clientesDirectorio[nitP] || ''),
              nit: String(p.nit || ''),
              facturaId: String(p.facturaId || 'AC101'),
              mes: String(p.mes || 'NOVIEMBRE').toUpperCase(),
              anio: String(p.anio || '2026'),
              valorNum: v,
              valorFormatted: formatearNumeroPysAcap(v),
              sumaLetras: numeroALetrasAcap(v),
            };
          });
          setListaPysAcap(prev => [...nuevosPys, ...prev]);
          if (!onAction) {
            actionLabel = 'Ver Paz y Salvos ACAP';
            onAction = () => { mostrarVista('acap-pazysalvo'); onClose?.(); };
          }
        }
      } else {
        if (Array.isArray(parsed.facturasProporcionales) && parsed.facturasProporcionales.length) {
          const nuevas = parsed.facturasProporcionales.map((fp: Record<string, unknown>) => {
            const nitFp = String(fp.nit || '').replace(/[^0-9]/g, '');
            return construirFacturaProporcional(nitFp || String(fp.nit), Number(fp.valorTotal), String(fp.contrato || ''), null, directorioLgc, clientesDirectorio[nitFp]);
          });
          nuevas.forEach(guardarFacturaLgcEnHistorial);
          setFacturasLgc(prev => [...prev, ...nuevas]);
          actionLabel = `Ver ${nuevas.length} Factura(s) Creada(s)`;
          onAction = () => { mostrarVista('facturas'); onClose?.(); };
        }
        if (Array.isArray(parsed.pazYSalvos) && parsed.pazYSalvos.length) {
          const nuevosPys = parsed.pazYSalvos.map((p: Record<string, unknown>) => {
            const v = Math.round(Number(p.valor) || 0);
            const nitP = String(p.nit || '').replace(/[^0-9]/g, '');
            return {
              fechaEmision: fechaCertificadoHoy(),
              nombreEmpresa: String(p.nombreEmpresa || clientesDirectorio[nitP] || ''),
              nit: String(p.nit || ''),
              mes: String(p.mes || 'OCTUBRE').toUpperCase(),
              sumaLetras: numeroALetras(v),
              facturaId: String(p.facturaId || 'LC880'),
              cantidad: '1',
              valorNumerico: v,
              valorFormatted: formatearPesosCol(v),
            };
          });
          setListaPysLgc(prev => [...nuevosPys, ...prev]);
          if (!onAction) {
            actionLabel = 'Ver Paz y Salvos';
            onAction = () => { mostrarVista('pazysalvo'); onClose?.(); };
          }
        }
      }

      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'bot', text: parsed.respuesta || 'Listo.', actionLabel, onAction }]);
    } catch (e: unknown) {
      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'bot', text: `❌ ${e instanceof Error ? e.message : 'Error'}` }]);
    } finally {
      setThinking(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={compact ? 'h-full flex flex-col' : 'space-y-4'}
    >
      <div
        className={`bg-white ${
          compact
            ? 'h-full flex flex-col p-3.5 gap-2.5'
            : `rounded-2xl border ${esAcap ? 'border-teal-200/80' : 'border-slate-200/80'} p-5 shadow-2xs space-y-4`
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h1 className={`${compact ? 'text-sm' : 'text-lg'} font-extrabold text-slate-900 flex items-center gap-2 m-0 truncate`}>
              <Sparkles className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} shrink-0 ${esAcap ? 'text-teal-600' : 'text-violet-600'}`} />
              <span className="truncate">
                {esAcap ? 'Copiloto IA ACAP · Siigo' : 'Copiloto IA LGC · Gemini'}
              </span>
            </h1>
            <p className="text-[11px] text-slate-500 mt-0.5 mb-0">
              Modelo: <strong>{modeloActivo}</strong> · Conectado a {Object.keys(clientesDirectorio).length} clientes
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {compact && (
              <button
                type="button"
                onClick={() => setMostrarKey(v => !v)}
                title="Configurar API Key de Gemini"
                className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
                  apiKey ? 'border-slate-200 text-slate-600 hover:bg-slate-100' : 'border-amber-300 bg-amber-50 text-amber-800'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Minimizar copiloto"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {(!compact || mostrarKey) && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              type="password"
              value={apiKey}
              onChange={e => guardarKey(e.target.value)}
              placeholder="API Key de Google AI Studio (AIza...)"
              className={`${compact ? 'flex-1 min-w-0' : 'w-60'} px-3 py-1.5 border border-slate-300 rounded-xl text-xs font-mono`}
            />
            <button
              type="button"
              onClick={probarConexion}
              disabled={thinking}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white text-xs font-bold cursor-pointer ${
                esAcap ? 'bg-teal-600 hover:bg-teal-700' : 'bg-violet-600 hover:bg-violet-700'
              }`}
            >
              <Plug className="w-3.5 h-3.5" /> Probar Key
            </button>
          </div>
        )}

        <label className={`border-2 border-dashed rounded-2xl ${compact ? 'p-2.5' : 'p-4'} flex items-center justify-center gap-2.5 cursor-pointer transition shrink-0 ${
          esAcap ? 'border-teal-300 hover:border-teal-500 bg-teal-50/40' : 'border-violet-300 hover:border-violet-500 bg-violet-50/40'
        }`}>
          <Camera className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} shrink-0 ${esAcap ? 'text-teal-600' : 'text-violet-600'}`} />
          <div className="min-w-0">
            <div className={`text-xs font-extrabold truncate ${esAcap ? 'text-teal-950' : 'text-violet-950'}`}>
              {scanningImg ? '⏳ Analizando imagen con Gemini Vision...' : (esAcap ? 'Subir foto de pedido Fruver / RPP / Refris' : 'Subir foto de tabla / pedido WhatsApp')}
            </div>
            {!compact && (
              <div className={`text-[11px] ${esAcap ? 'text-teal-700' : 'text-violet-700'}`}>
                Extrae ítems automáticamente y los carga listos en la mesa de trabajo
              </div>
            )}
          </div>
          <input type="file" accept="image/*" className="hidden" onChange={e => procesarImagen(e.target.files?.[0])} />
        </label>

        <div className={`${compact ? 'flex-1 min-h-0' : 'h-80'} overflow-y-auto border border-slate-200 rounded-2xl p-3 bg-slate-50 flex flex-col gap-2.5`}>
          {messages.map(m => (
            <div
              key={m.id}
              className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                m.role === 'user'
                  ? `self-end ${esAcap ? 'bg-teal-600' : 'bg-violet-600'} text-white rounded-br-xs font-medium`
                  : 'self-start bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
              }`}
            >
              <div>{m.text}</div>
              {m.actionLabel && m.onAction && (
                <button
                  type="button"
                  onClick={m.onAction}
                  className="mt-2 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                >
                  {m.actionLabel} →
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-2 shrink-0">
          <input
            type="text"
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') enviarMensaje(); }}
            placeholder={esAcap ? 'Ej: Factura Fruver de $6.400.000 para Los Ositos...' : 'Ej: Factura de $18.500.000 para Sin Barrera...'}
            className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-xl text-xs"
          />
          <button
            type="button"
            disabled={thinking}
            onClick={enviarMensaje}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-bold cursor-pointer shrink-0 ${
              esAcap ? 'bg-teal-600 hover:bg-teal-700' : 'bg-violet-600 hover:bg-violet-700'
            }`}
          >
            <Send className="w-3.5 h-3.5" /> {compact ? '' : (thinking ? 'Pensando...' : 'Enviar')}
          </button>
        </div>
      </div>
    </motion.div>
  );
};
