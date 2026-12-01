import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  combinarDirectorioAcapConDefault,
  construirDirectorioAcapDefault,
  ProductoDirectorioAcap,
} from '../data/acapData';
import {
  combinarDirectorioLgcConDefault,
  construirDirectorioLgcDefault,
  DIRECTORIO_EMPRESAS,
  ProductoDirectorioLgc,
} from '../data/lgcData';
import {
  asegurarSuperadminEnLista,
  AUDIT_LOG_LOCAL_KEY,
  AUDIT_LOG_SUPABASE_ID,
  AuditActionType,
  AuditLogEntry,
  CONFIG_USUARIOS_SUPABASE_ID,
  crearDefaultSuperadmin,
  EMAIL_AUTORIZADO,
  LAST_ACTIVITY_KEY,
  limpiarFallosLogin,
  normalizarUsuario,
  obtenerEstadoBloqueoLogin,
  obtenerPrimeraVistaPermitida,
  PERMISOS_PRESETS,
  PermisoClave,
  registrarFalloLogin,
  SESSION_IDLE_MS,
  SESSION_WARN_MS,
  sha256,
  USUARIOS_STORAGE_KEY,
  USUARIOS_UPDATED_KEY,
  UsuarioSistema,
  validarPasswordFuerte,
  VistaId,
} from '../lib/auth';
import { FacturaLgc } from '../lib/facturatech';
import { formatearNumeroPysAcap, formatearPesosCol, ItemFacturaComun, numeroALetras, numeroALetrasAcap } from '../lib/formatters';
import { ConfigSiigo, FacturaAcap } from '../lib/siigo';
import {
  CONFIG_DIR_ACAP_ID,
  CONFIG_DIR_LGC_ID,
  crearClienteSupabase,
  DEFAULT_SUPABASE_KEY,
  DEFAULT_SUPABASE_URL,
  eliminarRegistroSupabase,
  limpiarUrlSupabase,
  upsertRegistroSupabase,
} from '../lib/supabase';

export interface RegistroHistorialLgc {
  id: string | number;
  tipo: 'FACTURA' | 'PAZ Y SALVO';
  fecha: string;
  nit: string;
  cliente: string;
  contrato: string;
  total: number;
  itemsCount: number;
  ownerEmail?: string;
  facturaData?: FacturaLgc;
  pysData?: PazYSalvoLgcItem;
}

export interface PazYSalvoLgcItem {
  fechaEmision: string;
  nombreEmpresa: string;
  nit: string;
  mes: string;
  sumaLetras: string;
  facturaId: string;
  cantidad: string;
  valorNumerico?: number;
  valorFormatted: string;
}

export interface RegistroHistorialAcap {
  id: string;
  tipo: 'FACTURA SIIGO' | 'PAZ Y SALVO ACAP';
  fecha: string;
  consecutivo?: number;
  nit: string;
  cliente: string;
  observaciones?: string;
  total: number;
  itemsCount: number;
  ownerEmail?: string;
  facData?: FacturaAcap;
  pysData?: PazYSalvoAcapItem;
}

export interface PazYSalvoAcapItem {
  fechaEmision: string;
  nitEmisor: string;
  nombreEmpresa: string;
  nit: string;
  facturaId: string;
  mes: string;
  anio: string;
  valorNum: number;
  valorFormatted: string;
  sumaLetras: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export interface PlantillaPersonalizada {
  id: string;
  empresa: 'lgc' | 'acap';
  nombre: string;
  nit: string;
  cliente: string;
  tipoCanasta: string;
  observaciones: string;
  items: ItemFacturaComun[];
  creadaEn: string;
  ownerEmail: string;
}

interface AppContextValue {
  // UI & Toasts
  darkMode: boolean;
  toggleDarkMode: () => void;
  toasts: ToastMessage[];
  toast: (text: string, type?: ToastMessage['type']) => void;
  empresaActiva: 'lgc' | 'acap';
  vistaActiva: VistaId;
  seleccionarEmpresa: (emp: 'lgc' | 'acap') => void;
  mostrarVista: (vista: VistaId) => void;

  // Modals
  modalUsuariosOpen: boolean;
  setModalUsuariosOpen: (v: boolean) => void;
  modalMiClaveOpen: boolean;
  setModalMiClaveOpen: (v: boolean) => void;
  modalSupabaseOpen: boolean;
  setModalSupabaseOpen: (v: boolean) => void;
  clientesModalOpen: boolean;
  setClientesModalOpen: (v: boolean) => void;
  modalAuditOpen: boolean;
  setModalAuditOpen: (v: boolean) => void;

  // Directorio de Clientes / Asociaciones
  clientesDirectorio: Record<string, string>;
  guardarClienteDirectorio: (nit: string, nombre: string) => void;
  eliminarClienteDirectorio: (nit: string) => void;
  restaurarClientesBase: () => void;

  // Auth & Security
  usuarioActual: UsuarioSistema | null;
  authMode: 'supabase_auth' | 'local' | null;
  auditLogs: AuditLogEntry[];
  usuariosSistema: UsuarioSistema[];
  loginError: string;
  setLoginError: (msg: string) => void;
  iniciarSesion: (identificador: string, pass: string, remember: boolean) => Promise<boolean>;
  cerrarSesionManual: () => void;
  tienePermiso: (clave: PermisoClave) => boolean;
  guardarUsuarios: (lista: UsuarioSistema[], omitirNube?: boolean) => void;
  actualizarClavePropia: (actual: string, nueva: string) => Promise<{ ok: boolean; error?: string }>;

  // Inactivity 5+10 min timeout
  timeoutModalVisible: boolean;
  timeoutRemainingMs: number;
  extenderSesionActiva: () => void;
  cerrarSesionInmediata: () => void;

  // Supabase
  supabaseClient: SupabaseClient | null;
  cloudStatus: 'connected' | 'error' | 'disconnected';
  guardarConfigSupabase: (url: string, key: string) => Promise<{ ok: boolean; msg: string }>;
  sincronizarTodoDesdeSupabase: () => Promise<void>;

  // LGC State
  fechaVencLgc: string;
  setFechaVencLgc: (v: string) => void;
  facturasLgc: FacturaLgc[];
  setFacturasLgc: React.Dispatch<React.SetStateAction<FacturaLgc[]>>;
  directorioLgc: ProductoDirectorioLgc[];
  guardarDirectorioLgc: (lista: ProductoDirectorioLgc[], omitirNube?: boolean) => void;
  historialLgc: RegistroHistorialLgc[];
  historialLgcTodos: RegistroHistorialLgc[];
  guardarFacturaLgcEnHistorial: (fac: FacturaLgc) => void;
  agregarPysLgcEnHistorial: (pys: PazYSalvoLgcItem) => void;
  eliminarHistorialLgc: (id: string | number) => void;
  limpiarHistorialLgc: () => void;
  restaurarHistorialLgc: (data: RegistroHistorialLgc[]) => void;
  listaPysLgc: PazYSalvoLgcItem[];
  setListaPysLgc: React.Dispatch<React.SetStateAction<PazYSalvoLgcItem[]>>;
  enviarFacturasLgcAPazYSalvo: (facturas: FacturaLgc[], consecutivoIni: string, mes: string, fechaCert: string) => void;

  // ACAP State
  configSiigo: ConfigSiigo;
  setConfigSiigo: React.Dispatch<React.SetStateAction<ConfigSiigo>>;
  facturasAcap: FacturaAcap[];
  setFacturasAcap: React.Dispatch<React.SetStateAction<FacturaAcap[]>>;
  directorioAcap: ProductoDirectorioAcap[];
  guardarDirectorioAcap: (lista: ProductoDirectorioAcap[], omitirNube?: boolean) => void;
  historialAcap: RegistroHistorialAcap[];
  historialAcapTodos: RegistroHistorialAcap[];
  guardarFacturaAcapEnHistorial: (fac: FacturaAcap) => void;
  agregarPysAcapEnHistorial: (pys: PazYSalvoAcapItem) => void;
  eliminarHistorialAcap: (id: string) => void;
  limpiarHistorialAcap: () => void;
  restaurarHistorialAcap: (data: RegistroHistorialAcap[]) => void;
  listaPysAcap: PazYSalvoAcapItem[];
  setListaPysAcap: React.Dispatch<React.SetStateAction<PazYSalvoAcapItem[]>>;
  enviarFacturasAcapAPazYSalvo: (facturas: FacturaAcap[], mes: string, anio: string, fechaCert: string) => void;

  // Custom Templates by NIT
  plantillasGuardadas: PlantillaPersonalizada[];
  guardarPlantillaPersonalizada: (p: Omit<PlantillaPersonalizada, 'id' | 'creadaEn' | 'ownerEmail'>) => void;
  eliminarPlantillaPersonalizada: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function fechaUltimoDiaMes(): string {
  const hoy = new Date();
  const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
  const y = ultimoDia.getFullYear();
  const m = String(ultimoDia.getMonth() + 1).padStart(2, '0');
  const d = String(ultimoDia.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function hoyLocalIso(): string {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, '0');
  const d = String(hoy.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fechaCertificadoHoy(): string {
  const hoy = new Date();
  const meses = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  return `${String(hoy.getDate()).padStart(2, '0')} DE ${meses[hoy.getMonth()]} ${hoy.getFullYear()}`;
}

function cargarLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function obtenerClavesDirectorioUsuario(emailRaw?: string | null) {
  const norm = String(emailRaw || EMAIL_AUTORIZADO).trim().toLowerCase() || EMAIL_AUTORIZADO;
  const esPrincipal = norm === EMAIL_AUTORIZADO;
  const sufijo = esPrincipal ? '' : `__${norm}`;
  return {
    email: norm,
    lgcLocal: `lgc_directorio_productos_v1${sufijo}`,
    lgcUpdated: `lgc_directorio_productos_updated${sufijo}`,
    lgcSupabaseId: `${CONFIG_DIR_LGC_ID}${sufijo}`,
    acapLocal: `acap_directorio_productos_v1${sufijo}`,
    acapUpdated: `acap_directorio_productos_updated${sufijo}`,
    acapSupabaseId: `${CONFIG_DIR_ACAP_ID}${sufijo}`,
    plantillasLocal: `lgc_plantillas_nit_v1${sufijo}`,
    plantillasUpdated: `lgc_plantillas_nit_updated${sufijo}`,
    plantillasSupabaseId: `CONFIG_PLANTILLAS_USUARIO${sufijo}`,
    clientesLocal: `lgc_clientes_dir_v1${sufijo}`,
    clientesUpdated: `lgc_clientes_dir_updated${sufijo}`,
    clientesSupabaseId: `CONFIG_CLIENTES_USUARIO${sufijo}`,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('lgc_dark_mode') === '1');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('lgc_dark_mode', darkMode ? '1' : '0');
  }, [darkMode]);
  const toggleDarkMode = useCallback(() => setDarkMode(d => !d), []);

  const [plantillasGuardadas, setPlantillasGuardadas] = useState<PlantillaPersonalizada[]>(() =>
    cargarLocal<PlantillaPersonalizada[]>(obtenerClavesDirectorioUsuario().plantillasLocal, [])
  );
  const [clientesDirectorio, setClientesDirectorio] = useState<Record<string, string>>(() => {
    const saved = cargarLocal<Record<string, string> | null>(obtenerClavesDirectorioUsuario().clientesLocal, null);
    return saved && typeof saved === 'object' ? saved : { ...DIRECTORIO_EMPRESAS };
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev.slice(-3), { id, text, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3800);
  }, []);

  // Usuarios & Auth
  const [usuariosSistema, setUsuariosSistema] = useState<UsuarioSistema[]>(() => {
    const saved = cargarLocal<UsuarioSistema[]>(USUARIOS_STORAGE_KEY, []);
    const norm = saved.length ? asegurarSuperadminEnLista(saved) : [crearDefaultSuperadmin()];
    localStorage.setItem(USUARIOS_STORAGE_KEY, JSON.stringify(norm));
    return norm;
  });

  const [usuarioActual, setUsuarioActual] = useState<UsuarioSistema | null>(null);
  const [authMode, setAuthMode] = useState<'supabase_auth' | 'local' | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => cargarLocal<AuditLogEntry[]>(AUDIT_LOG_LOCAL_KEY, []));
  const [loginError, setLoginError] = useState('');
  const [empresaActiva, setEmpresaActiva] = useState<'lgc' | 'acap'>('lgc');
  const [vistaActiva, setVistaActiva] = useState<VistaId>('facturas');

  // Modals
  const [modalUsuariosOpen, setModalUsuariosOpen] = useState(false);
  const [modalMiClaveOpen, setModalMiClaveOpen] = useState(false);
  const [modalSupabaseOpen, setModalSupabaseOpen] = useState(false);
  const [clientesModalOpen, setClientesModalOpen] = useState(false);
  const [modalAuditOpen, setModalAuditOpen] = useState(false);

  // Inactivity 5+10 min
  const [timeoutModalVisible, setTimeoutModalVisible] = useState(false);
  const [timeoutRemainingMs, setTimeoutRemainingMs] = useState(SESSION_WARN_MS);
  const lastActivityRef = useRef<number>(Date.now());
  const throttleRef = useRef<number>(0);

  // Supabase
  const [supabaseClient, setSupabaseClient] = useState<SupabaseClient | null>(() => crearClienteSupabase());
  const [cloudStatus, setCloudStatus] = useState<'connected' | 'error' | 'disconnected'>(() =>
    crearClienteSupabase() ? 'connected' : 'disconnected'
  );

  // LGC States
  const [fechaVencLgc, setFechaVencLgc] = useState<string>(() => fechaUltimoDiaMes());
  const [facturasLgc, setFacturasLgc] = useState<FacturaLgc[]>([]);
  const [directorioLgc, setDirectorioLgc] = useState<ProductoDirectorioLgc[]>(() =>
    combinarDirectorioLgcConDefault(cargarLocal<ProductoDirectorioLgc[]>('lgc_directorio_productos_v1', []))
  );
  const [historialLgc, setHistorialLgc] = useState<RegistroHistorialLgc[]>(() =>
    cargarLocal<RegistroHistorialLgc[]>('lgc_historial_v1', [])
  );
  const [listaPysLgc, setListaPysLgc] = useState<PazYSalvoLgcItem[]>(() => [{
    fechaEmision: fechaCertificadoHoy(),
    nombreEmpresa: 'ASOCIACION DE PADRES USUARIOS DE HOGARES COMUNITARIOS DE BIENESTAR CHAPARRAL LA LLANURITA',
    nit: '800141359',
    mes: 'OCTUBRE',
    sumaLetras: 'SIETE MILLONES OCHENTA Y DOS MIL NOVECIENTOS PESOS',
    facturaId: 'LC871',
    cantidad: '1',
    valorNumerico: 7082900,
    valorFormatted: '$ 7.082.900,00',
  }]);

  // ACAP States
  const [configSiigo, setConfigSiigo] = useState<ConfigSiigo>(() => {
    const saved = cargarLocal<Partial<ConfigSiigo>>('lgc_siigo_cfg_v1', {});
    const defFecha = fechaUltimoDiaMes();
    return {
      tipoComp: saved.tipoComp || '2',
      consecutivoIni: saved.consecutivoIni || 2311,
      vendedor: saved.vendedor || '901499932',
      codProducto: saved.codProducto || '500',
      formaPago: saved.formaPago || '2',
      fechaElab: saved.fechaElab || defFecha,
      fechaVenc: saved.fechaVenc || defFecha,
      codIva5: saved.codIva5 || '4',
      codIva19: saved.codIva19 || '1',
    };
  });

  useEffect(() => {
    try { localStorage.setItem('lgc_siigo_cfg_v1', JSON.stringify(configSiigo)); } catch {}
  }, [configSiigo]);

  const [facturasAcap, setFacturasAcap] = useState<FacturaAcap[]>([]);
  const [directorioAcap, setDirectorioAcap] = useState<ProductoDirectorioAcap[]>(() =>
    combinarDirectorioAcapConDefault(cargarLocal<ProductoDirectorioAcap[]>('acap_directorio_productos_v1', []))
  );
  const [historialAcap, setHistorialAcap] = useState<RegistroHistorialAcap[]>(() =>
    cargarLocal<RegistroHistorialAcap[]>('acap_historial_v1', [])
  );
  const [listaPysAcap, setListaPysAcap] = useState<PazYSalvoAcapItem[]>([]);

  const tienePermiso = useCallback((clave: PermisoClave): boolean => {
    if (!usuarioActual) return true;
    if (usuarioActual.rol === 'SUPERADMIN') return true;
    return !!(usuarioActual.permisos && usuarioActual.permisos[clave]);
  }, [usuarioActual]);

  const limpiarSesionStorage = useCallback(() => {
    localStorage.removeItem('lgc_auth_user');
    localStorage.removeItem('lgc_auth_token');
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    sessionStorage.removeItem('lgc_auth_user');
    sessionStorage.removeItem('lgc_auth_token');
    sessionStorage.removeItem('lgc_auth_mode');
    sessionStorage.removeItem(LAST_ACTIVITY_KEY);
  }, []);

  const limpiarMesaTrabajo = useCallback(() => {
    setFacturasLgc([]);
    setFacturasAcap([]);
    setListaPysAcap([]);
  }, []);

  const registrarAuditoria = useCallback((
    accion: AuditActionType,
    email: string,
    detalle: string,
    modeOverride?: 'supabase_auth' | 'local',
    omitirNube = false
  ) => {
    const entry: AuditLogEntry = {
      id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      fecha: new Date().toISOString(),
      email: String(email || 'anonimo').toLowerCase(),
      accion,
      detalle,
      authMode: modeOverride || authMode || undefined,
      dispositivo: typeof navigator !== 'undefined'
        ? (/Mobi|Android/i.test(navigator.userAgent) ? 'Móvil' : 'Escritorio')
        : 'Web',
    };
    setAuditLogs(prev => {
      const next = [entry, ...prev].slice(0, 250);
      localStorage.setItem(AUDIT_LOG_LOCAL_KEY, JSON.stringify(next));
      if (!omitirNube && supabaseClient) {
        upsertRegistroSupabase(supabaseClient, {
          id: AUDIT_LOG_SUPABASE_ID,
          userEmail: email || EMAIL_AUTORIZADO,
          nit: 'AUDIT',
          cliente: 'BITACORA_SEGURIDAD_LGC_ACAP',
          total: next.length,
          datos: { id: AUDIT_LOG_SUPABASE_ID, updatedAt: Date.now(), logs: next },
        });
      }
      return next;
    });
  }, [authMode, supabaseClient]);

  const cerrarSesionAutomatica = useCallback((motivo?: string) => {
    if (usuarioActual) {
      registrarAuditoria('LOGOUT', usuarioActual.email, motivo || 'Cierre automático por inactividad');
    }
    supabaseClient?.auth.signOut().catch(() => {});
    limpiarSesionStorage();
    limpiarMesaTrabajo();
    setTimeoutModalVisible(false);
    setAuthMode(null);
    setUsuarioActual(null);
    if (motivo) setLoginError(motivo);
  }, [usuarioActual, registrarAuditoria, supabaseClient, limpiarSesionStorage, limpiarMesaTrabajo]);

  const cerrarSesionManual = useCallback(() => {
    if (usuarioActual) {
      registrarAuditoria('LOGOUT', usuarioActual.email, 'Cierre de sesión manual');
    }
    supabaseClient?.auth.signOut().catch(() => {});
    limpiarSesionStorage();
    limpiarMesaTrabajo();
    setTimeoutModalVisible(false);
    setAuthMode(null);
    setUsuarioActual(null);
    setLoginError('');
  }, [usuarioActual, registrarAuditoria, supabaseClient, limpiarSesionStorage, limpiarMesaTrabajo]);

  const cerrarSesionInmediata = useCallback(() => {
    if (usuarioActual) {
      registrarAuditoria('LOGOUT', usuarioActual.email, 'Cierre inmediato desde aviso');
    }
    supabaseClient?.auth.signOut().catch(() => {});
    limpiarSesionStorage();
    limpiarMesaTrabajo();
    setTimeoutModalVisible(false);
    setAuthMode(null);
    setUsuarioActual(null);
    setLoginError('');
  }, [usuarioActual, registrarAuditoria, supabaseClient, limpiarSesionStorage, limpiarMesaTrabajo]);

  const extenderSesionActiva = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    throttleRef.current = now;
    sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    setTimeoutModalVisible(false);
    setTimeoutRemainingMs(SESSION_WARN_MS);
  }, []);

  // Restaurar sesión ÚNICAMENTE si fue F5 / Recargar; nueva pestaña o cerrar/abrir siempre pide login
  useEffect(() => {
    localStorage.removeItem('lgc_auth_user');
    localStorage.removeItem('lgc_auth_token');
    localStorage.removeItem(LAST_ACTIVITY_KEY);

    const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const isReload = navEntry?.type === 'reload';
    if (!isReload) {
      limpiarSesionStorage();
      return;
    }

    const userId = sessionStorage.getItem('lgc_auth_user');
    const token = sessionStorage.getItem('lgc_auth_token');
    if (!userId || !token) return;
    const found = usuariosSistema.find(u => u.email === userId.toLowerCase() || u.usuario === userId.toLowerCase());
    if (found && found.activo !== false && found.passHash === token) {
      const lastAct = Number(sessionStorage.getItem(LAST_ACTIVITY_KEY) || 0);
      const now = Date.now();
      if (lastAct > 0 && (now - lastAct) >= SESSION_IDLE_MS + SESSION_WARN_MS) {
        cerrarSesionAutomatica('⏱️ Tu sesión expiró por inactividad (5 min + 10 min de espera). Ingresa nuevamente.');
        return;
      }
      lastActivityRef.current = lastAct > 0 ? lastAct : now;
      sessionStorage.setItem(LAST_ACTIVITY_KEY, String(lastActivityRef.current));
      const storedMode = sessionStorage.getItem('lgc_auth_mode');
      setAuthMode(storedMode === 'supabase_auth' ? 'supabase_auth' : 'local');
      setUsuarioActual(found);
      const prim = obtenerPrimeraVistaPermitida(found);
      setVistaActiva(prim);
      setEmpresaActiva(prim.startsWith('acap') ? 'acap' : 'lgc');
    } else {
      limpiarSesionStorage();
    }
  }, []); // Solo al montar

  // Listeners + Timer de inactividad 5 min + 10 min
  useEffect(() => {
    if (!usuarioActual) return;

    const onActivity = () => {
      if (timeoutModalVisible) return;
      const now = Date.now();
      if (now - throttleRef.current < 3000) return;
      throttleRef.current = now;
      lastActivityRef.current = now;
      sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'] as const;
    events.forEach(ev => window.addEventListener(ev, onActivity, { passive: true }));

    const checker = setInterval(() => {
      const stored = Number(sessionStorage.getItem(LAST_ACTIVITY_KEY) || lastActivityRef.current);
      if (stored > lastActivityRef.current) lastActivityRef.current = stored;
      const elapsed = Date.now() - lastActivityRef.current;

      if (elapsed >= SESSION_IDLE_MS + SESSION_WARN_MS) {
        cerrarSesionAutomatica('⏱️ Tu sesión se cerró automáticamente por inactividad (5 min + 10 min de espera). Ingresa nuevamente para continuar.');
      } else if (elapsed >= SESSION_IDLE_MS) {
        setTimeoutModalVisible(true);
        setTimeoutRemainingMs(Math.max(0, SESSION_IDLE_MS + SESSION_WARN_MS - elapsed));
      } else if (timeoutModalVisible) {
        setTimeoutModalVisible(false);
      }
    }, 1000);

    return () => {
      events.forEach(ev => window.removeEventListener(ev, onActivity));
      clearInterval(checker);
    };
  }, [usuarioActual, timeoutModalVisible, cerrarSesionAutomatica]);

  // Sincronización desde Supabase
  const sincronizarTodoDesdeSupabase = useCallback(async (clientOverride?: SupabaseClient, emailOverride?: string) => {
    const client = clientOverride || supabaseClient;
    if (!client) return;
    const claves = obtenerClavesDirectorioUsuario(emailOverride || usuarioActual?.email);
    try {
      const { data, error } = await client.from('historial_facturas').select('*').order('created_at', { ascending: false });
      if (error || !Array.isArray(data)) {
        if (error) setCloudStatus('error');
        return;
      }
      setCloudStatus('connected');

      const nuevosLgc: RegistroHistorialLgc[] = [];
      const nuevosAcap: RegistroHistorialAcap[] = [];

      data.forEach((row: Record<string, unknown>) => {
        const rowId = String(row.id);
        const datos = row.datos as Record<string, unknown> | undefined;

        if (rowId === CONFIG_USUARIOS_SUPABASE_ID && datos && Array.isArray(datos.usuarios)) {
          const cloudUpd = Number(datos.updatedAt) || 0;
          const localUpd = Number(localStorage.getItem(USUARIOS_UPDATED_KEY) || 0);
          if (cloudUpd >= localUpd) {
            const merged = asegurarSuperadminEnLista(datos.usuarios as Partial<UsuarioSistema>[]);
            setUsuariosSistema(merged);
            localStorage.setItem(USUARIOS_STORAGE_KEY, JSON.stringify(merged));
            localStorage.setItem(USUARIOS_UPDATED_KEY, String(cloudUpd));
          }
          return;
        }

        if (rowId === AUDIT_LOG_SUPABASE_ID && datos && Array.isArray(datos.logs)) {
          const cloudLogs = datos.logs as AuditLogEntry[];
          setAuditLogs(prev => {
            const ids = new Set(prev.map(x => x.id));
            const merged = [...prev, ...cloudLogs.filter(x => !ids.has(x.id))]
              .sort((a, b) => b.fecha.localeCompare(a.fecha))
              .slice(0, 250);
            localStorage.setItem(AUDIT_LOG_LOCAL_KEY, JSON.stringify(merged));
            return merged;
          });
          return;
        }

        if (rowId === claves.lgcSupabaseId && datos && Array.isArray(datos.productos)) {
          const cloudUpd = Number(datos.updatedAt) || 0;
          const localUpd = Number(localStorage.getItem(claves.lgcUpdated) || 0);
          if (cloudUpd > localUpd) {
            const merged = combinarDirectorioLgcConDefault(datos.productos as ProductoDirectorioLgc[]);
            setDirectorioLgc(merged);
            localStorage.setItem(claves.lgcLocal, JSON.stringify(merged));
            localStorage.setItem(claves.lgcUpdated, String(cloudUpd));
          }
          return;
        }

        if (rowId === claves.acapSupabaseId && datos && Array.isArray(datos.productos)) {
          const cloudUpd = Number(datos.updatedAt) || 0;
          const localUpd = Number(localStorage.getItem(claves.acapUpdated) || 0);
          if (cloudUpd > localUpd) {
            const merged = combinarDirectorioAcapConDefault(datos.productos as ProductoDirectorioAcap[]);
            setDirectorioAcap(merged);
            localStorage.setItem(claves.acapLocal, JSON.stringify(merged));
            localStorage.setItem(claves.acapUpdated, String(cloudUpd));
          }
          return;
        }

        if (rowId === claves.plantillasSupabaseId && datos && Array.isArray(datos.plantillas)) {
          const cloudUpd = Number(datos.updatedAt) || 0;
          const localUpd = Number(localStorage.getItem(claves.plantillasUpdated) || 0);
          if (cloudUpd > localUpd) {
            const list = datos.plantillas as PlantillaPersonalizada[];
            setPlantillasGuardadas(list);
            localStorage.setItem(claves.plantillasLocal, JSON.stringify(list));
            localStorage.setItem(claves.plantillasUpdated, String(cloudUpd));
          }
          return;
        }

        if (rowId === claves.clientesSupabaseId && datos && datos.clientes && typeof datos.clientes === 'object') {
          const cloudUpd = Number(datos.updatedAt) || 0;
          const localUpd = Number(localStorage.getItem(claves.clientesUpdated) || 0);
          if (cloudUpd > localUpd) {
            const nextClientes = datos.clientes as Record<string, string>;
            setClientesDirectorio(nextClientes);
            localStorage.setItem(claves.clientesLocal, JSON.stringify(nextClientes));
            localStorage.setItem(claves.clientesUpdated, String(cloudUpd));
          }
          return;
        }

        // Ignorar configuraciones de directorios de otros usuarios
        if (rowId.startsWith(CONFIG_DIR_LGC_ID) || rowId.startsWith(CONFIG_DIR_ACAP_ID) || rowId.startsWith('CONFIG_')) {
          return;
        }

        if (rowId.startsWith('ACAP_')) {
          if (datos) {
            const ownerEmail = String(datos.ownerEmail || row.user_email || EMAIL_AUTORIZADO).toLowerCase();
            nuevosAcap.push({ ...(datos as unknown as RegistroHistorialAcap), ownerEmail });
          }
          return;
        }

        if (datos) {
          const ownerEmail = String(datos.ownerEmail || row.user_email || EMAIL_AUTORIZADO).toLowerCase();
          nuevosLgc.push({ ...(datos as unknown as RegistroHistorialLgc), ownerEmail });
        }
      });

      if (nuevosAcap.length) {
        setHistorialAcap(prev => {
          const ids = new Set(prev.map(x => String(x.id)));
          const added = nuevosAcap.filter(x => !ids.has(String(x.id)));
          if (!added.length) return prev;
          const next = [...prev, ...added];
          localStorage.setItem('acap_historial_v1', JSON.stringify(next));
          return next;
        });
      }

      if (nuevosLgc.length) {
        setHistorialLgc(prev => {
          const ids = new Set(prev.map(x => String(x.id)));
          const added = nuevosLgc.filter(x => !ids.has(String(x.id)));
          if (!added.length) return prev;
          const next = [...prev, ...added];
          localStorage.setItem('lgc_historial_v1', JSON.stringify(next));
          return next;
        });
      }
    } catch {
      setCloudStatus('error');
    }
  }, [supabaseClient, usuarioActual?.email]);

  // Recargar catálogos propios del usuario únicamente después de autenticarse
  useEffect(() => {
    if (!usuarioActual) return;
    const claves = obtenerClavesDirectorioUsuario(usuarioActual.email);
    const localLgc = cargarLocal<ProductoDirectorioLgc[] | null>(claves.lgcLocal, null);
    setDirectorioLgc(localLgc ? combinarDirectorioLgcConDefault(localLgc) : construirDirectorioLgcDefault());
    const localAcap = cargarLocal<ProductoDirectorioAcap[] | null>(claves.acapLocal, null);
    setDirectorioAcap(localAcap ? combinarDirectorioAcapConDefault(localAcap) : construirDirectorioAcapDefault());
    const localPlantillas = cargarLocal<PlantillaPersonalizada[]>(claves.plantillasLocal, []);
    setPlantillasGuardadas(Array.isArray(localPlantillas) ? localPlantillas : []);
    const localClientes = cargarLocal<Record<string, string> | null>(claves.clientesLocal, null);
    setClientesDirectorio(localClientes && typeof localClientes === 'object' ? localClientes : { ...DIRECTORIO_EMPRESAS });
    if (supabaseClient) sincronizarTodoDesdeSupabase(supabaseClient, usuarioActual.email);
  }, [usuarioActual?.email]);

  const guardarConfigSupabase = useCallback(async (urlRaw: string, keyRaw: string) => {
    const url = limpiarUrlSupabase(urlRaw);
    const key = keyRaw.trim();
    if (!url || !key) return { ok: false, msg: 'Debes ingresar URL y Anon Key.' };
    try {
      const client = crearClienteSupabase(url, key);
      if (!client) return { ok: false, msg: 'Credenciales inválidas.' };
      const { error } = await client.from('historial_facturas').select('id').limit(1);
      if (error && error.code !== 'PGRST116') return { ok: false, msg: error.message };
      localStorage.setItem('lgc_supabase_url', url);
      localStorage.setItem('lgc_supabase_key', key);
      setSupabaseClient(client);
      setCloudStatus('connected');
      await sincronizarTodoDesdeSupabase(client);
      toast('Conexión con Supabase guardada y sincronizada', 'success');
      return { ok: true, msg: 'Conexión exitosa y datos sincronizados.' };
    } catch (e: unknown) {
      setCloudStatus('error');
      return { ok: false, msg: e instanceof Error ? e.message : 'Error conectando a Supabase.' };
    }
  }, [sincronizarTodoDesdeSupabase, toast]);

  const iniciarSesion = useCallback(async (identificador: string, pass: string, remember: boolean): Promise<boolean> => {
    const bloqueo = obtenerEstadoBloqueoLogin();
    if (bloqueo.bloqueado) {
      const segs = Math.ceil(bloqueo.remainingMs / 1000);
      const mins = Math.floor(segs / 60);
      const rem = segs % 60;
      setLoginError(`🔒 Demasiados intentos fallidos. Espera ${mins}:${String(rem).padStart(2, '0')} antes de volver a intentar.`);
      return false;
    }

    const id = identificador.trim().toLowerCase();
    if (!id || !pass) {
      setLoginError('Por favor ingresa tu correo/usuario y contraseña.');
      return false;
    }

    let listaActiva = usuariosSistema;
    let usr = listaActiva.find(u => u.email === id || (u.usuario && u.usuario === id));

    if (!usr && supabaseClient) {
      try {
        const { data } = await supabaseClient
          .from('historial_facturas')
          .select('datos')
          .eq('id', CONFIG_USUARIOS_SUPABASE_ID)
          .maybeSingle();
        const datos = data?.datos as Record<string, unknown> | undefined;
        if (datos && Array.isArray(datos.usuarios)) {
          const merged = asegurarSuperadminEnLista(datos.usuarios as Partial<UsuarioSistema>[]);
          listaActiva = merged;
          setUsuariosSistema(merged);
          localStorage.setItem(USUARIOS_STORAGE_KEY, JSON.stringify(merged));
          usr = merged.find(u => u.email === id || (u.usuario && u.usuario === id));
        }
      } catch {
        // Si RLS ya bloquea lectura anónima, se valida directamente por Supabase Auth abajo
      }
    }

    if (usr && usr.activo === false) {
      setLoginError('Este usuario está desactivado. Contacta al administrador.');
      return false;
    }

    const emailCandidato = (usr?.email || id).trim().toLowerCase();
    const passHash = await sha256(pass);

    let modeAutenticado: 'supabase_auth' | 'local' | null = null;
    let usrFinal: UsuarioSistema | undefined = usr;

    if (supabaseClient && emailCandidato.includes('@')) {
      try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: emailCandidato,
          password: pass,
        });
        if (!error && data?.session) {
          modeAutenticado = 'supabase_auth';
          if (usrFinal) {
            if (usrFinal.passHash !== passHash) {
              usrFinal = { ...usrFinal, passHash };
              const nextList = listaActiva.map(u => u.id === usrFinal!.id ? usrFinal! : u);
              setUsuariosSistema(nextList);
              localStorage.setItem(USUARIOS_STORAGE_KEY, JSON.stringify(nextList));
            }
          } else {
            usrFinal = normalizarUsuario({
              id: data.user?.id ? `usr_${data.user.id}` : `usr_${Date.now()}`,
              nombre: emailCandidato.split('@')[0].toUpperCase(),
              email: emailCandidato,
              usuario: emailCandidato,
              passHash,
              rol: emailCandidato === EMAIL_AUTORIZADO ? 'SUPERADMIN' : 'OPERADOR',
              activo: true,
            });
            const nextList = asegurarSuperadminEnLista([...listaActiva, usrFinal]);
            setUsuariosSistema(nextList);
            localStorage.setItem(USUARIOS_STORAGE_KEY, JSON.stringify(nextList));
          }
        }
      } catch {
        // Fallback local si no responde Auth
      }
    }

    if (!modeAutenticado && usrFinal && passHash === usrFinal.passHash) {
      modeAutenticado = 'local';
    }

    if (!modeAutenticado || !usrFinal) {
      const fallo = registrarFalloLogin();
      if (fallo.bloqueado) {
        registrarAuditoria('LOGIN_BLOQUEADO', emailCandidato, 'Cuenta bloqueada 5 min tras 5 intentos fallidos', undefined, true);
        setLoginError('🔒 Bloqueado por 5 minutos tras 5 intentos fallidos.');
      } else {
        registrarAuditoria('LOGIN_FAIL', emailCandidato, `Contraseña o usuario incorrecto (${fallo.attempts}/${5})`, undefined, true);
        setLoginError(`Usuario o contraseña incorrectos. Te quedan ${fallo.restantes} intento(s).`);
      }
      return false;
    }

    if (usrFinal.activo === false) {
      supabaseClient?.auth.signOut().catch(() => {});
      setLoginError('Este usuario está desactivado. Contacta al administrador.');
      return false;
    }

    limpiarFallosLogin();
    const now = Date.now();
    lastActivityRef.current = now;
    throttleRef.current = now;
    sessionStorage.setItem('lgc_auth_user', usrFinal.email);
    sessionStorage.setItem('lgc_auth_token', usrFinal.passHash);
    sessionStorage.setItem('lgc_auth_mode', modeAutenticado);
    sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    localStorage.removeItem('lgc_auth_user');
    localStorage.removeItem('lgc_auth_token');
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    if (remember) {
      localStorage.setItem('lgc_remember_email', id);
    } else {
      localStorage.removeItem('lgc_remember_email');
    }

    setLoginError('');
    limpiarMesaTrabajo();
    setAuthMode(modeAutenticado);
    setUsuarioActual(usrFinal);
    const prim = obtenerPrimeraVistaPermitida(usrFinal);
    setVistaActiva(prim);
    setEmpresaActiva(prim.startsWith('acap') ? 'acap' : 'lgc');
    registrarAuditoria(
      'LOGIN_OK',
      usrFinal.email,
      modeAutenticado === 'supabase_auth'
        ? 'Ingreso verificado con Supabase Auth (JWT)'
        : 'Ingreso validado localmente',
      modeAutenticado
    );
    toast(`Bienvenido, ${usrFinal.nombre.split(' ')[0]}`, 'success');
    return true;
  }, [usuariosSistema, supabaseClient, limpiarMesaTrabajo, registrarAuditoria, toast]);

  const guardarUsuarios = useCallback((lista: UsuarioSistema[], omitirNube = false) => {
    const norm = asegurarSuperadminEnLista(lista);
    const updatedAt = Date.now();
    setUsuariosSistema(norm);
    localStorage.setItem(USUARIOS_STORAGE_KEY, JSON.stringify(norm));
    localStorage.setItem(USUARIOS_UPDATED_KEY, String(updatedAt));
    if (usuarioActual) {
      const yo = norm.find(u => u.id === usuarioActual.id || u.email === usuarioActual.email);
      if (yo) {
        setUsuarioActual(yo);
        if (sessionStorage.getItem('lgc_auth_user')) sessionStorage.setItem('lgc_auth_token', yo.passHash);
      }
    }
    if (!omitirNube) {
      upsertRegistroSupabase(supabaseClient, {
        id: CONFIG_USUARIOS_SUPABASE_ID,
        nit: 'CONFIG',
        cliente: 'USUARIOS_SISTEMA_LGC_ACAP',
        total: norm.length,
        datos: { id: CONFIG_USUARIOS_SUPABASE_ID, updatedAt, usuarios: norm },
      });
      if (usuarioActual) {
        registrarAuditoria('USUARIOS_MODIFICADOS', usuarioActual.email, `Lista de usuarios actualizada (${norm.length} cuentas)`);
      }
    }
  }, [supabaseClient, usuarioActual, registrarAuditoria]);

  const actualizarClavePropia = useCallback(async (actual: string, nueva: string) => {
    if (!usuarioActual) return { ok: false, error: 'Sin sesión activa.' };
    const pol = validarPasswordFuerte(nueva);
    if (!pol.ok) return { ok: false, error: pol.error || 'Contraseña débil.' };
    const actualHash = await sha256(actual);
    if (actualHash !== usuarioActual.passHash) return { ok: false, error: 'La contraseña actual es incorrecta.' };
    if (supabaseClient && authMode === 'supabase_auth') {
      const { error } = await supabaseClient.auth.updateUser({ password: nueva });
      if (error) return { ok: false, error: `Supabase Auth: ${error.message}` };
    }
    const nuevoHash = await sha256(nueva);
    const updated = usuariosSistema.map(u => u.id === usuarioActual.id ? { ...u, passHash: nuevoHash } : u);
    guardarUsuarios(updated);
    registrarAuditoria('CAMBIO_CLAVE', usuarioActual.email, 'Actualizó su contraseña de acceso');
    toast('Contraseña actualizada correctamente', 'success');
    return { ok: true };
  }, [usuarioActual, authMode, supabaseClient, usuariosSistema, guardarUsuarios, registrarAuditoria, toast]);

  const seleccionarEmpresa = useCallback((emp: 'lgc' | 'acap') => {
    if (usuarioActual) {
      if (emp === 'lgc' && !tienePermiso('lgc_acceso')) {
        toast('No tienes permiso para acceder a La Gran Cosecha.', 'error');
        return;
      }
      if (emp === 'acap' && !tienePermiso('acap_acceso')) {
        toast('No tienes permiso para acceder a ACAP.', 'error');
        return;
      }
    }
    setEmpresaActiva(emp);
    if (emp === 'acap') {
      const v: VistaId = tienePermiso('acap_facturas') ? 'acap'
        : tienePermiso('acap_pazysalvo') ? 'acap-pazysalvo'
        : tienePermiso('acap_productos') ? 'acap-productos'
        : tienePermiso('acap_historial') ? 'acap-historial' : 'acap-ia';
      setVistaActiva(v);
    } else {
      const v: VistaId = tienePermiso('lgc_facturas') ? 'facturas'
        : tienePermiso('lgc_pazysalvo') ? 'pazysalvo'
        : tienePermiso('lgc_productos') ? 'productos'
        : tienePermiso('lgc_historial') ? 'historial' : 'ia';
      setVistaActiva(v);
    }
  }, [usuarioActual, tienePermiso, toast]);

  const mostrarVista = useCallback((vista: VistaId) => {
    const mapVistaPerm: Record<VistaId, [PermisoClave, PermisoClave]> = {
      'facturas': ['lgc_acceso', 'lgc_facturas'],
      'pazysalvo': ['lgc_acceso', 'lgc_pazysalvo'],
      'productos': ['lgc_acceso', 'lgc_productos'],
      'historial': ['lgc_acceso', 'lgc_historial'],
      'ia': ['lgc_acceso', 'lgc_ia'],
      'acap': ['acap_acceso', 'acap_facturas'],
      'acap-pazysalvo': ['acap_acceso', 'acap_pazysalvo'],
      'acap-productos': ['acap_acceso', 'acap_productos'],
      'acap-historial': ['acap_acceso', 'acap_historial'],
      'acap-ia': ['acap_acceso', 'acap_ia'],
    };
    const [reqEmp, reqMod] = mapVistaPerm[vista];
    if (usuarioActual && (!tienePermiso(reqEmp) || !tienePermiso(reqMod))) {
      toast('No tienes permiso para ver este módulo.', 'warning');
      return;
    }
    setEmpresaActiva(vista.startsWith('acap') ? 'acap' : 'lgc');
    setVistaActiva(vista);
  }, [usuarioActual, tienePermiso, toast]);

  const emailActualNorm = (usuarioActual?.email || EMAIL_AUTORIZADO).toLowerCase();

  // LGC Mutations (aisladas por usuario)
  const guardarDirectorioLgc = useCallback((lista: ProductoDirectorioLgc[], omitirNube = false) => {
    const now = Date.now();
    const claves = obtenerClavesDirectorioUsuario(emailActualNorm);
    setDirectorioLgc(lista);
    localStorage.setItem(claves.lgcLocal, JSON.stringify(lista));
    localStorage.setItem(claves.lgcUpdated, String(now));
    if (!omitirNube) {
      upsertRegistroSupabase(supabaseClient, {
        id: claves.lgcSupabaseId,
        userEmail: emailActualNorm,
        nit: 'CONFIG',
        cliente: `DIRECTORIO PRODUCTOS LGC (${emailActualNorm})`,
        total: lista.length,
        datos: { id: claves.lgcSupabaseId, ownerEmail: emailActualNorm, updatedAt: now, productos: lista },
      });
    }
  }, [supabaseClient, emailActualNorm]);

  const guardarFacturaLgcEnHistorial = useCallback((fac: FacturaLgc) => {
    const tot = fac.items.filter(i => i.activo).reduce((s, it) => {
      const b = Math.round(it.cantidad * it.valorUnitario * 100) / 100;
      const iv = it.ivaPct > 0 ? Math.round(b * (it.ivaPct / 100) * 100) / 100 : 0;
      return Math.round((s + b + iv) * 100) / 100;
    }, 0);
    const idFinal = fac.id || Date.now() + Math.floor(Math.random() * 10000);
    const registro: RegistroHistorialLgc = {
      id: idFinal,
      tipo: 'FACTURA',
      fecha: hoyLocalIso(),
      nit: fac.nit,
      cliente: clientesDirectorio[fac.nit] || DIRECTORIO_EMPRESAS[fac.nit] || fac.cliente || `NIT ${fac.nit}`,
      contrato: fac.contrato || '',
      total: tot,
      itemsCount: fac.items.filter(x => x.activo).length,
      ownerEmail: emailActualNorm,
      facturaData: JSON.parse(JSON.stringify(fac)),
    };
    setHistorialLgc(prev => {
      const ix = prev.findIndex(x => String(x.id) === String(idFinal));
      const next = ix >= 0 ? prev.map((x, i) => (i === ix ? registro : x)) : [registro, ...prev];
      const capped = next.slice(0, 500);
      localStorage.setItem('lgc_historial_v1', JSON.stringify(capped));
      return capped;
    });
    upsertRegistroSupabase(supabaseClient, {
      id: String(registro.id),
      userEmail: emailActualNorm,
      fecha: registro.fecha,
      nit: registro.nit,
      cliente: registro.cliente,
      total: registro.total,
      datos: registro,
    });
  }, [supabaseClient, emailActualNorm, clientesDirectorio]);

  const agregarPysLgcEnHistorial = useCallback((pys: PazYSalvoLgcItem) => {
    const reg: RegistroHistorialLgc = {
      id: Date.now() + Math.floor(Math.random() * 100000),
      tipo: 'PAZ Y SALVO',
      fecha: hoyLocalIso(),
      nit: pys.nit,
      cliente: pys.nombreEmpresa,
      contrato: `Factura ${pys.facturaId} (${pys.mes})`,
      total: pys.valorNumerico || 0,
      itemsCount: 1,
      ownerEmail: emailActualNorm,
      pysData: pys,
    };
    setHistorialLgc(prev => {
      const next = [reg, ...prev].slice(0, 500);
      localStorage.setItem('lgc_historial_v1', JSON.stringify(next));
      return next;
    });
    upsertRegistroSupabase(supabaseClient, {
      id: String(reg.id),
      userEmail: emailActualNorm,
      fecha: reg.fecha,
      nit: reg.nit,
      cliente: reg.cliente,
      total: reg.total,
      datos: reg,
    });
  }, [supabaseClient, emailActualNorm]);

  const eliminarHistorialLgc = useCallback((id: string | number) => {
    const item = historialLgc.find(x => String(x.id) === String(id));
    if (item && usuarioActual?.rol !== 'SUPERADMIN' && (item.ownerEmail || EMAIL_AUTORIZADO).toLowerCase() !== emailActualNorm) {
      toast('Solo puedes eliminar registros de tu propio usuario.', 'warning');
      return;
    }
    setHistorialLgc(prev => {
      const next = prev.filter(x => String(x.id) !== String(id));
      localStorage.setItem('lgc_historial_v1', JSON.stringify(next));
      return next;
    });
    eliminarRegistroSupabase(supabaseClient, String(id));
  }, [supabaseClient, historialLgc, usuarioActual?.rol, emailActualNorm, toast]);

  const limpiarHistorialLgc = useCallback(() => {
    setHistorialLgc(prev => {
      const restantes = prev.filter(x => (x.ownerEmail || EMAIL_AUTORIZADO).toLowerCase() !== emailActualNorm);
      localStorage.setItem('lgc_historial_v1', JSON.stringify(restantes));
      return restantes;
    });
  }, [emailActualNorm]);

  const restaurarHistorialLgc = useCallback((data: RegistroHistorialLgc[]) => {
    const stamped = data.map(r => ({ ...r, ownerEmail: (r.ownerEmail || emailActualNorm).toLowerCase() }));
    setHistorialLgc(stamped);
    localStorage.setItem('lgc_historial_v1', JSON.stringify(stamped));
  }, [emailActualNorm]);

  const enviarFacturasLgcAPazYSalvo = useCallback((facturas: FacturaLgc[], consecutivoIni: string, mes: string, fechaCert: string) => {
    const num = parseInt((consecutivoIni || '871').replace(/[^0-9]/g, ''), 10) || 871;
    const nuevas = facturas.map((f, idx) => {
      const tot = Math.round(f.items.filter(i => i.activo).reduce((s, it) => {
        const b = it.cantidad * it.valorUnitario;
        return s + b + (it.ivaPct > 0 ? b * (it.ivaPct / 100) : 0);
      }, 0));
      const emp = clientesDirectorio[f.nit] || DIRECTORIO_EMPRESAS[f.nit] || f.cliente || `ASOCIACION NIT ${f.nit}`;
      return {
        fechaEmision: fechaCert || fechaCertificadoHoy(),
        nombreEmpresa: emp,
        nit: f.nit,
        mes,
        sumaLetras: numeroALetras(tot),
        facturaId: `LC${num + idx}`,
        cantidad: '1',
        valorNumerico: tot,
        valorFormatted: formatearPesosCol(tot),
      };
    });
    setListaPysLgc(nuevas);
    nuevas.forEach(agregarPysLgcEnHistorial);
    mostrarVista('pazysalvo');
  }, [mostrarVista, clientesDirectorio, agregarPysLgcEnHistorial]);

  // ACAP Mutations (aisladas por usuario)
  const guardarDirectorioAcap = useCallback((lista: ProductoDirectorioAcap[], omitirNube = false) => {
    const now = Date.now();
    const claves = obtenerClavesDirectorioUsuario(emailActualNorm);
    setDirectorioAcap(lista);
    localStorage.setItem(claves.acapLocal, JSON.stringify(lista));
    localStorage.setItem(claves.acapUpdated, String(now));
    if (!omitirNube) {
      upsertRegistroSupabase(supabaseClient, {
        id: claves.acapSupabaseId,
        userEmail: emailActualNorm,
        nit: 'CONFIG_ACAP',
        cliente: `DIRECTORIO PRODUCTOS ACAP (${emailActualNorm})`,
        total: lista.length,
        datos: { id: claves.acapSupabaseId, ownerEmail: emailActualNorm, updatedAt: now, productos: lista },
      });
    }
  }, [supabaseClient, emailActualNorm]);

  const guardarFacturaAcapEnHistorial = useCallback((fac: FacturaAcap) => {
    const tot = fac.items.filter(i => i.activo).reduce((s, it) => s + it.cantidad * it.valorUnitario * (1 + (it.ivaPct || 0) / 100), 0);
    const idStr = String(fac.id).startsWith('ACAP_') ? String(fac.id) : `ACAP_${fac.id}`;
    const reg: RegistroHistorialAcap = {
      id: idStr,
      tipo: 'FACTURA SIIGO',
      fecha: hoyLocalIso(),
      consecutivo: fac.consecutivo,
      nit: fac.nit,
      cliente: fac.cliente,
      observaciones: fac.observaciones,
      total: Math.round(tot),
      itemsCount: fac.items.filter(i => i.activo).length,
      ownerEmail: emailActualNorm,
      facData: JSON.parse(JSON.stringify(fac)),
    };
    setHistorialAcap(prev => {
      const ix = prev.findIndex(x => String(x.id) === idStr);
      const next = ix >= 0 ? prev.map((x, i) => (i === ix ? reg : x)) : [reg, ...prev];
      const capped = next.slice(0, 500);
      localStorage.setItem('acap_historial_v1', JSON.stringify(capped));
      return capped;
    });
    upsertRegistroSupabase(supabaseClient, {
      id: idStr,
      userEmail: emailActualNorm,
      fecha: reg.fecha,
      nit: reg.nit,
      cliente: reg.cliente,
      total: reg.total,
      datos: reg,
    });
  }, [configSiigo.fechaElab, supabaseClient, emailActualNorm]);

  const agregarPysAcapEnHistorial = useCallback((pys: PazYSalvoAcapItem) => {
    const reg: RegistroHistorialAcap = {
      id: `ACAP_PYS_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      tipo: 'PAZ Y SALVO ACAP',
      fecha: hoyLocalIso(),
      nit: pys.nit,
      cliente: pys.nombreEmpresa,
      observaciones: `Factura ${pys.facturaId} · ${pys.mes} ${pys.anio}`,
      total: pys.valorNum,
      itemsCount: 1,
      ownerEmail: emailActualNorm,
      pysData: pys,
    };
    setHistorialAcap(prev => {
      const next = [reg, ...prev].slice(0, 500);
      localStorage.setItem('acap_historial_v1', JSON.stringify(next));
      return next;
    });
    upsertRegistroSupabase(supabaseClient, {
      id: reg.id,
      userEmail: emailActualNorm,
      fecha: reg.fecha,
      nit: reg.nit,
      cliente: reg.cliente,
      total: reg.total,
      datos: reg,
    });
  }, [supabaseClient, emailActualNorm]);

  const eliminarHistorialAcap = useCallback((id: string) => {
    const item = historialAcap.find(x => String(x.id) === String(id));
    if (item && usuarioActual?.rol !== 'SUPERADMIN' && (item.ownerEmail || EMAIL_AUTORIZADO).toLowerCase() !== emailActualNorm) {
      toast('Solo puedes eliminar registros de tu propio usuario.', 'warning');
      return;
    }
    setHistorialAcap(prev => {
      const next = prev.filter(x => String(x.id) !== String(id));
      localStorage.setItem('acap_historial_v1', JSON.stringify(next));
      return next;
    });
    eliminarRegistroSupabase(supabaseClient, id);
  }, [supabaseClient, historialAcap, usuarioActual?.rol, emailActualNorm, toast]);

  const limpiarHistorialAcap = useCallback(() => {
    setHistorialAcap(prev => {
      const restantes = prev.filter(x => (x.ownerEmail || EMAIL_AUTORIZADO).toLowerCase() !== emailActualNorm);
      localStorage.setItem('acap_historial_v1', JSON.stringify(restantes));
      return restantes;
    });
  }, [emailActualNorm]);

  const restaurarHistorialAcap = useCallback((data: RegistroHistorialAcap[]) => {
    const stamped = data.map(r => ({ ...r, ownerEmail: (r.ownerEmail || emailActualNorm).toLowerCase() }));
    setHistorialAcap(stamped);
    localStorage.setItem('acap_historial_v1', JSON.stringify(stamped));
  }, [emailActualNorm]);

  const historialLgcUsuario = useMemo(
    () => historialLgc.filter(h => (h.ownerEmail || EMAIL_AUTORIZADO).toLowerCase() === emailActualNorm),
    [historialLgc, emailActualNorm]
  );

  const historialAcapUsuario = useMemo(
    () => historialAcap.filter(h => (h.ownerEmail || EMAIL_AUTORIZADO).toLowerCase() === emailActualNorm),
    [historialAcap, emailActualNorm]
  );

  const enviarFacturasAcapAPazYSalvo = useCallback((facturas: FacturaAcap[], mes: string, anio: string, fechaCert: string) => {
    const nuevas = facturas.map(f => {
      const tot = Math.round(f.items.filter(i => i.activo).reduce((s, it) => s + it.cantidad * it.valorUnitario * (1 + (it.ivaPct || 0) / 100), 0));
      return {
        fechaEmision: fechaCert || fechaCertificadoHoy(),
        nitEmisor: '9001499932-1',
        nombreEmpresa: f.cliente || clientesDirectorio[f.nit] || DIRECTORIO_EMPRESAS[f.nit] || `TERCERO NIT ${f.nit}`,
        nit: f.nit,
        facturaId: String(f.consecutivo || ''),
        mes,
        anio,
        valorNum: tot,
        valorFormatted: formatearNumeroPysAcap(tot),
        sumaLetras: numeroALetrasAcap(tot),
      };
    });
    setListaPysAcap(prev => [...nuevas, ...prev]);
    nuevas.forEach(agregarPysAcapEnHistorial);
    mostrarVista('acap-pazysalvo');
  }, [mostrarVista, clientesDirectorio, agregarPysAcapEnHistorial]);

  const persistirClientesDirectorio = useCallback((next: Record<string, string>) => {
    const now = Date.now();
    const claves = obtenerClavesDirectorioUsuario(emailActualNorm);
    localStorage.setItem(claves.clientesLocal, JSON.stringify(next));
    localStorage.setItem(claves.clientesUpdated, String(now));
    upsertRegistroSupabase(supabaseClient, {
      id: claves.clientesSupabaseId,
      userEmail: emailActualNorm,
      nit: 'CLIENTES_DIR',
      cliente: `DIRECTORIO CLIENTES (${emailActualNorm})`,
      total: Object.keys(next).length,
      datos: { id: claves.clientesSupabaseId, ownerEmail: emailActualNorm, updatedAt: now, clientes: next },
    });
  }, [emailActualNorm, supabaseClient]);

  const guardarClienteDirectorio = useCallback((nitRaw: string, nombreRaw: string) => {
    const nit = nitRaw.trim().replace(/[^0-9]/g, '');
    const nombre = nombreRaw.trim().toUpperCase();
    if (!nit || !nombre) {
      toast('Ingresa un NIT numérico y una razón social válida.', 'error');
      return;
    }
    setClientesDirectorio(prev => {
      const next = { ...prev, [nit]: nombre };
      persistirClientesDirectorio(next);
      return next;
    });
    toast(`Cliente NIT ${nit} guardado en el directorio`, 'success');
  }, [persistirClientesDirectorio, toast]);

  const eliminarClienteDirectorio = useCallback((nitRaw: string) => {
    const nit = nitRaw.trim();
    setClientesDirectorio(prev => {
      const next = { ...prev };
      delete next[nit];
      persistirClientesDirectorio(next);
      return next;
    });
    toast(`Cliente NIT ${nit} eliminado del directorio`, 'info');
  }, [persistirClientesDirectorio, toast]);

  const restaurarClientesBase = useCallback(() => {
    setClientesDirectorio(prev => {
      const next = { ...DIRECTORIO_EMPRESAS, ...prev };
      persistirClientesDirectorio(next);
      return next;
    });
    toast('Asociaciones base restauradas al directorio', 'success');
  }, [persistirClientesDirectorio, toast]);

  const guardarPlantillaPersonalizada = useCallback((p: Omit<PlantillaPersonalizada, 'id' | 'creadaEn' | 'ownerEmail'>) => {
    const now = Date.now();
    const claves = obtenerClavesDirectorioUsuario(emailActualNorm);
    const nueva: PlantillaPersonalizada = {
      ...p,
      id: `tpl_${now}_${Math.floor(Math.random() * 1000)}`,
      creadaEn: new Date().toISOString().slice(0, 10),
      ownerEmail: emailActualNorm,
      items: JSON.parse(JSON.stringify(p.items)),
    };
    setPlantillasGuardadas(prev => {
      const next = [nueva, ...prev];
      localStorage.setItem(claves.plantillasLocal, JSON.stringify(next));
      localStorage.setItem(claves.plantillasUpdated, String(now));
      upsertRegistroSupabase(supabaseClient, {
        id: claves.plantillasSupabaseId,
        userEmail: emailActualNorm,
        nit: 'PLANTILLA',
        cliente: `PLANTILLAS USUARIO (${emailActualNorm})`,
        total: next.length,
        datos: { id: claves.plantillasSupabaseId, ownerEmail: emailActualNorm, updatedAt: now, plantillas: next },
      });
      return next;
    });
    toast(`Plantilla "${p.nombre}" guardada para NIT ${p.nit}`, 'success');
  }, [emailActualNorm, supabaseClient, toast]);

  const eliminarPlantillaPersonalizada = useCallback((id: string) => {
    const now = Date.now();
    const claves = obtenerClavesDirectorioUsuario(emailActualNorm);
    setPlantillasGuardadas(prev => {
      const next = prev.filter(x => x.id !== id);
      localStorage.setItem(claves.plantillasLocal, JSON.stringify(next));
      localStorage.setItem(claves.plantillasUpdated, String(now));
      upsertRegistroSupabase(supabaseClient, {
        id: claves.plantillasSupabaseId,
        userEmail: emailActualNorm,
        nit: 'PLANTILLA',
        cliente: `PLANTILLAS USUARIO (${emailActualNorm})`,
        total: next.length,
        datos: { id: claves.plantillasSupabaseId, ownerEmail: emailActualNorm, updatedAt: now, plantillas: next },
      });
      return next;
    });
    toast('Plantilla eliminada', 'info');
  }, [emailActualNorm, supabaseClient, toast]);

  const value = useMemo<AppContextValue>(() => ({
    darkMode, toggleDarkMode,
    toasts, toast,
    empresaActiva, vistaActiva, seleccionarEmpresa, mostrarVista,
    modalUsuariosOpen, setModalUsuariosOpen,
    modalMiClaveOpen, setModalMiClaveOpen,
    modalSupabaseOpen, setModalSupabaseOpen,
    clientesModalOpen, setClientesModalOpen,
    modalAuditOpen, setModalAuditOpen,
    clientesDirectorio, guardarClienteDirectorio, eliminarClienteDirectorio, restaurarClientesBase,
    usuarioActual, authMode, auditLogs, usuariosSistema, loginError, setLoginError,
    iniciarSesion, cerrarSesionManual, tienePermiso, guardarUsuarios, actualizarClavePropia,
    timeoutModalVisible, timeoutRemainingMs, extenderSesionActiva, cerrarSesionInmediata,
    supabaseClient, cloudStatus, guardarConfigSupabase,
    sincronizarTodoDesdeSupabase: () => sincronizarTodoDesdeSupabase(),
    fechaVencLgc, setFechaVencLgc,
    facturasLgc, setFacturasLgc,
    directorioLgc, guardarDirectorioLgc,
    historialLgc: historialLgcUsuario,
    historialLgcTodos: historialLgc,
    guardarFacturaLgcEnHistorial, agregarPysLgcEnHistorial, eliminarHistorialLgc, limpiarHistorialLgc, restaurarHistorialLgc,
    listaPysLgc, setListaPysLgc, enviarFacturasLgcAPazYSalvo,
    configSiigo, setConfigSiigo,
    facturasAcap, setFacturasAcap,
    directorioAcap, guardarDirectorioAcap,
    historialAcap: historialAcapUsuario,
    historialAcapTodos: historialAcap,
    guardarFacturaAcapEnHistorial, agregarPysAcapEnHistorial, eliminarHistorialAcap, limpiarHistorialAcap, restaurarHistorialAcap,
    listaPysAcap, setListaPysAcap, enviarFacturasAcapAPazYSalvo,
    plantillasGuardadas, guardarPlantillaPersonalizada, eliminarPlantillaPersonalizada,
  }), [
    darkMode, toggleDarkMode,
    toasts, toast, empresaActiva, vistaActiva, seleccionarEmpresa, mostrarVista,
    modalUsuariosOpen, modalMiClaveOpen, modalSupabaseOpen, clientesModalOpen, modalAuditOpen,
    clientesDirectorio, guardarClienteDirectorio, eliminarClienteDirectorio, restaurarClientesBase,
    usuarioActual, authMode, auditLogs, usuariosSistema, loginError, iniciarSesion, cerrarSesionManual, tienePermiso, guardarUsuarios, actualizarClavePropia,
    timeoutModalVisible, timeoutRemainingMs, extenderSesionActiva, cerrarSesionInmediata,
    supabaseClient, cloudStatus, guardarConfigSupabase, sincronizarTodoDesdeSupabase,
    fechaVencLgc, facturasLgc, directorioLgc, guardarDirectorioLgc,
    historialLgcUsuario, historialLgc, guardarFacturaLgcEnHistorial, agregarPysLgcEnHistorial, eliminarHistorialLgc, limpiarHistorialLgc, restaurarHistorialLgc,
    listaPysLgc, enviarFacturasLgcAPazYSalvo,
    configSiigo, facturasAcap, directorioAcap, guardarDirectorioAcap,
    historialAcapUsuario, historialAcap, guardarFacturaAcapEnHistorial, agregarPysAcapEnHistorial, eliminarHistorialAcap, limpiarHistorialAcap, restaurarHistorialAcap,
    listaPysAcap, enviarFacturasAcapAPazYSalvo,
    plantillasGuardadas, guardarPlantillaPersonalizada, eliminarPlantillaPersonalizada,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
