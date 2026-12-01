import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Plug, Send, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DIRECTORIO_EMPRESAS } from '../data/lgcData';
import { construirFacturaProporcional, cuadrarRefrigeriosSinBarrera, FacturaLgc } from '../lib/facturatech';
import {
  buscarPrecioHistoricoFamis,
  calcularTotalItems,
  detectarUnidad,
  fmtCOP,
  limpiarDesc,
  limpiarNumero,
  normalizarIvaTarifa,
  obtenerPrefijo,
} from '../lib/formatters';

interface ChatMsg {
  id: number;
  role: 'user' | 'bot';
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const LgcCopilotoIA: React.FC = () => {
  const {
    directorioLgc,
    setFacturasLgc,
    guardarFacturaLgcEnHistorial,
    setListaPysLgc,
    mostrarVista,
    toast,
  } = useApp();

  const [apiKey, setApiKey] = useState(() => localStorage.getItem('lgc_gemini_key') || '');
  const [modeloActivo, setModeloActivo] = useState('Auto-modelo');
  const [chatInput, setChatInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [scanningImg, setScanningImg] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 1,
      role: 'bot',
      text: '👋 ¡Hola! Soy tu Copiloto IA con Gemini. Pega una foto de WhatsApp/tabla de refrigerios o pídeme generar facturas proporcionales o certificados Paz y Salvo.',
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
      const msg = e instanceof Error ? e.message : 'Error';
      toast(msg, 'error');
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

      const promptVision = `Eres un experto extractor de tablas de facturación de alimentos e ICBF para La Gran Cosecha.
Directorio de empresas (NIT -> Nombre): ${JSON.stringify(DIRECTORIO_EMPRESAS)}.
Responde ÚNICAMENTE en JSON válido:
{ "cliente": "...", "nit": "900244596", "contrato": "...", "granTotal": 173537, "items": [{ "descripcion": "...", "unidad": "94", "cantidad": 16, "valorUnitario": 0, "ivaPct": 0 }] }`;

      const data = await llamarGemini([
        { text: promptVision },
        { inline_data: { mime_type: file.type || 'image/png', data: base64 } },
      ]);

      const parsed = JSON.parse(limpiarJson(data.candidates?.[0]?.content?.parts?.[0]?.text || '{}'));
      if (!Array.isArray(parsed.items) || !parsed.items.length) throw new Error('No se detectaron ítems en la imagen.');

      const nitFinal = String(parsed.nit || '900244596');
      const nombreFinal = parsed.cliente || DIRECTORIO_EMPRESAS[nitFinal] || `CLIENTE NIT ${nitFinal}`;
      const granTotal = typeof parsed.granTotal === 'string' ? limpiarNumero(parsed.granTotal) : (Number(parsed.granTotal) || 0);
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
      const sistema = `Eres el asistente contable de LGC (John Alexander Balaguera).
Directorio: ${JSON.stringify(DIRECTORIO_EMPRESAS)}.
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

      if (Array.isArray(parsed.facturasProporcionales) && parsed.facturasProporcionales.length) {
        const nuevas = parsed.facturasProporcionales.map((fp: Record<string, unknown>) =>
          construirFacturaProporcional(String(fp.nit), Number(fp.valorTotal), String(fp.contrato || ''), null, directorioLgc)
        );
        nuevas.forEach(guardarFacturaLgcEnHistorial);
        setFacturasLgc(prev => [...prev, ...nuevas]);
        actionLabel = `Ver ${nuevas.length} Factura(s) Creada(s)`;
        onAction = () => mostrarVista('facturas');
      }

      if (Array.isArray(parsed.pazYSalvos) && parsed.pazYSalvos.length) {
        const nuevosPys = parsed.pazYSalvos.map((p: Record<string, unknown>) => ({
          fechaEmision: new Date().toISOString().slice(0, 10),
          nombreEmpresa: String(p.nombreEmpresa || DIRECTORIO_EMPRESAS[String(p.nit)] || ''),
          nit: String(p.nit || ''),
          mes: String(p.mes || 'OCTUBRE'),
          sumaLetras: String(Number(p.valor) || 0),
          facturaId: String(p.facturaId || 'LC880'),
          cantidad: '1',
          valorFormatted: fmtCOP(Number(p.valor) || 0),
        }));
        setListaPysLgc(prev => [...nuevosPys, ...prev]);
        if (!onAction) {
          actionLabel = 'Ver Paz y Salvos';
          onAction = () => mostrarVista('pazysalvo');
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
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 m-0">
              <Sparkles className="w-5 h-5 text-violet-600" /> Copiloto IA + Escáner de Capturas (Gemini)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">Modelo activo: <strong>{modeloActivo}</strong></p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="password"
              value={apiKey}
              onChange={e => guardarKey(e.target.value)}
              placeholder="API Key de Google AI Studio (AIza...)"
              className="w-60 px-3 py-1.5 border border-slate-300 rounded-xl text-xs font-mono"
            />
            <button
              type="button"
              onClick={probarConexion}
              disabled={thinking}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plug className="w-3.5 h-3.5" /> Probar API Key
            </button>
          </div>
        </div>

        {/* Dropzone Imagen */}
        <label className="border-2 border-dashed border-violet-300 hover:border-violet-500 bg-violet-50/40 rounded-2xl p-4 flex items-center justify-center gap-3 cursor-pointer transition">
          <Camera className="w-6 h-6 text-violet-600 shrink-0" />
          <div>
            <div className="text-xs font-extrabold text-violet-950">
              {scanningImg ? '⏳ Analizando imagen con Gemini Vision...' : 'Subir captura o foto de tabla de refrigerios / pedido WhatsApp'}
            </div>
            <div className="text-[11px] text-violet-700">Extrae ítems automáticamente y calcula precios en la mesa de trabajo</div>
          </div>
          <input type="file" accept="image/*" className="hidden" onChange={e => procesarImagen(e.target.files?.[0])} />
        </label>

        {/* Chat */}
        <div className="h-80 overflow-y-auto border border-slate-200 rounded-2xl p-4 bg-slate-50 flex flex-col gap-2.5">
          {messages.map(m => (
            <div
              key={m.id}
              className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'self-end bg-violet-600 text-white rounded-br-xs font-medium'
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

        <div className="flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') enviarMensaje(); }}
            placeholder="Ej: Créame una factura proporcional de $18.500.000 para Sin Barrera..."
            className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs"
          />
          <button
            type="button"
            disabled={thinking}
            onClick={enviarMensaje}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> {thinking ? 'Pensando...' : 'Enviar'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};
