export const HASH_CORRECTO = '201bce2458f00a54130c695ca8d1658319b32206d495adf175847b57bd4a4151';
export const EMAIL_AUTORIZADO = 'cristian.gonzalez210427@gmail.com';
export const USUARIOS_STORAGE_KEY = 'lgc_usuarios_v1';
export const USUARIOS_UPDATED_KEY = 'lgc_usuarios_updated';
export const CONFIG_USUARIOS_SUPABASE_ID = 'CONFIG_USUARIOS_SISTEMA';

export const SESSION_IDLE_MS = 5 * 60 * 1000; // 5 minutos sin actividad
export const SESSION_WARN_MS = 10 * 60 * 1000; // 10 minutos de aviso antes de cerrar
export const LAST_ACTIVITY_KEY = 'lgc_last_activity';

export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_MS = 5 * 60 * 1000; // 5 minutos de bloqueo por fuerza bruta
export const LOGIN_LOCKOUT_KEY = 'lgc_login_lockout_v1';
export const AUDIT_LOG_SUPABASE_ID = 'CONFIG_AUDIT_LOG_SISTEMA';
export const AUDIT_LOG_LOCAL_KEY = 'lgc_audit_log_v1';

export type AuditActionType =
  | 'LOGIN_OK'
  | 'LOGIN_FAIL'
  | 'LOGIN_BLOQUEADO'
  | 'LOGOUT'
  | 'CAMBIO_CLAVE'
  | 'USUARIOS_MODIFICADOS';

export interface AuditLogEntry {
  id: string;
  fecha: string;
  email: string;
  accion: AuditActionType;
  detalle: string;
  authMode?: 'supabase_auth' | 'local';
  dispositivo?: string;
}

export function validarPasswordFuerte(pass: string): { ok: boolean; error?: string } {
  if (pass.length < 8) {
    return { ok: false, error: 'La contraseña debe tener mínimo 8 caracteres.' };
  }
  if (!/[A-Z]/.test(pass)) {
    return { ok: false, error: 'La contraseña debe incluir al menos una letra mayúscula (A-Z).' };
  }
  if (!/[0-9]/.test(pass)) {
    return { ok: false, error: 'La contraseña debe incluir al menos un número (0-9).' };
  }
  if (!/[^A-Za-z0-9]/.test(pass)) {
    return { ok: false, error: 'La contraseña debe incluir al menos un símbolo (ej: @, #, $, !, _).' };
  }
  return { ok: true };
}

interface LockoutState {
  attempts: number;
  lockedUntil: number;
}

function leerEstadoLockout(): LockoutState {
  try {
    const raw = localStorage.getItem(LOGIN_LOCKOUT_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<LockoutState>;
    return {
      attempts: Number(parsed.attempts) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

export function obtenerEstadoBloqueoLogin(): { bloqueado: boolean; remainingMs: number; attempts: number } {
  const state = leerEstadoLockout();
  const now = Date.now();
  if (state.lockedUntil > now) {
    return { bloqueado: true, remainingMs: state.lockedUntil - now, attempts: state.attempts };
  }
  if (state.lockedUntil > 0 && state.lockedUntil <= now) {
    localStorage.removeItem(LOGIN_LOCKOUT_KEY);
    return { bloqueado: false, remainingMs: 0, attempts: 0 };
  }
  return { bloqueado: false, remainingMs: 0, attempts: state.attempts };
}

export function registrarFalloLogin(): { bloqueado: boolean; remainingMs: number; attempts: number; restantes: number } {
  const actual = obtenerEstadoBloqueoLogin();
  if (actual.bloqueado) {
    return { ...actual, restantes: 0 };
  }
  const attempts = actual.attempts + 1;
  if (attempts >= LOGIN_MAX_ATTEMPTS) {
    const lockedUntil = Date.now() + LOGIN_LOCKOUT_MS;
    localStorage.setItem(LOGIN_LOCKOUT_KEY, JSON.stringify({ attempts, lockedUntil }));
    return { bloqueado: true, remainingMs: LOGIN_LOCKOUT_MS, attempts, restantes: 0 };
  }
  localStorage.setItem(LOGIN_LOCKOUT_KEY, JSON.stringify({ attempts, lockedUntil: 0 }));
  return { bloqueado: false, remainingMs: 0, attempts, restantes: LOGIN_MAX_ATTEMPTS - attempts };
}

export function limpiarFallosLogin(): void {
  localStorage.removeItem(LOGIN_LOCKOUT_KEY);
}

export const PERMISOS_CLAVES = [
  'lgc_acceso', 'lgc_facturas', 'lgc_pazysalvo', 'lgc_productos', 'lgc_historial', 'lgc_ia',
  'acap_acceso', 'acap_facturas', 'acap_pazysalvo', 'acap_productos', 'acap_historial', 'acap_ia',
  'gestion_usuarios', 'config_nube',
] as const;

export type PermisoClave = (typeof PERMISOS_CLAVES)[number];
export type RolUsuario = 'SUPERADMIN' | 'ADMIN' | 'OPERADOR' | 'OPERADOR_LGC' | 'OPERADOR_ACAP' | 'SOLO_LECTURA';
export type PermisosMap = Record<PermisoClave, boolean>;

export interface UsuarioSistema {
  id: string;
  nombre: string;
  email: string;
  usuario: string;
  passHash: string;
  rol: RolUsuario;
  activo: boolean;
  permisos: PermisosMap;
}

export const PERMISOS_PRESETS: Record<RolUsuario, PermisosMap> = {
  SUPERADMIN: {
    lgc_acceso: true, lgc_facturas: true, lgc_pazysalvo: true, lgc_productos: true, lgc_historial: true, lgc_ia: true,
    acap_acceso: true, acap_facturas: true, acap_pazysalvo: true, acap_productos: true, acap_historial: true, acap_ia: true,
    gestion_usuarios: true, config_nube: true,
  },
  ADMIN: {
    lgc_acceso: true, lgc_facturas: true, lgc_pazysalvo: true, lgc_productos: true, lgc_historial: true, lgc_ia: true,
    acap_acceso: true, acap_facturas: true, acap_pazysalvo: true, acap_productos: true, acap_historial: true, acap_ia: true,
    gestion_usuarios: false, config_nube: true,
  },
  OPERADOR: {
    lgc_acceso: true, lgc_facturas: true, lgc_pazysalvo: true, lgc_productos: false, lgc_historial: true, lgc_ia: true,
    acap_acceso: true, acap_facturas: true, acap_pazysalvo: true, acap_productos: false, acap_historial: true, acap_ia: true,
    gestion_usuarios: false, config_nube: false,
  },
  OPERADOR_LGC: {
    lgc_acceso: true, lgc_facturas: true, lgc_pazysalvo: true, lgc_productos: true, lgc_historial: true, lgc_ia: true,
    acap_acceso: false, acap_facturas: false, acap_pazysalvo: false, acap_productos: false, acap_historial: false, acap_ia: false,
    gestion_usuarios: false, config_nube: false,
  },
  OPERADOR_ACAP: {
    lgc_acceso: false, lgc_facturas: false, lgc_pazysalvo: false, lgc_productos: false, lgc_historial: false, lgc_ia: false,
    acap_acceso: true, acap_facturas: true, acap_pazysalvo: true, acap_productos: true, acap_historial: true, acap_ia: true,
    gestion_usuarios: false, config_nube: false,
  },
  SOLO_LECTURA: {
    lgc_acceso: true, lgc_facturas: false, lgc_pazysalvo: false, lgc_productos: false, lgc_historial: true, lgc_ia: false,
    acap_acceso: true, acap_facturas: false, acap_pazysalvo: false, acap_productos: false, acap_historial: true, acap_ia: false,
    gestion_usuarios: false, config_nube: false,
  },
};

export function crearDefaultSuperadmin(): UsuarioSistema {
  return {
    id: 'usr_superadmin_1',
    nombre: 'CRISTIAN GONZALEZ',
    email: EMAIL_AUTORIZADO,
    usuario: 'cristian.admin@acap.com',
    passHash: HASH_CORRECTO,
    rol: 'SUPERADMIN',
    activo: true,
    permisos: { ...PERMISOS_PRESETS.SUPERADMIN },
  };
}

export function normalizarUsuario(u: Partial<UsuarioSistema>): UsuarioSistema {
  const rol: RolUsuario = u.rol && PERMISOS_PRESETS[u.rol] ? u.rol : 'OPERADOR';
  const base = { ...PERMISOS_PRESETS[rol] };
  if (u.permisos && typeof u.permisos === 'object') {
    PERMISOS_CLAVES.forEach(k => {
      if (typeof u.permisos![k] === 'boolean') base[k] = u.permisos![k];
    });
  }
  if (rol === 'SUPERADMIN') {
    PERMISOS_CLAVES.forEach(k => { base[k] = true; });
  }
  return {
    id: String(u.id || `usr_${Date.now()}_${Math.floor(Math.random() * 1000)}`),
    nombre: String(u.nombre || 'Usuario').trim(),
    email: String(u.email || '').trim().toLowerCase(),
    usuario: String(u.usuario || '').trim().toLowerCase(),
    passHash: String(u.passHash || HASH_CORRECTO),
    rol,
    activo: u.activo !== false,
    permisos: base,
  };
}

export function asegurarSuperadminEnLista(lista: Partial<UsuarioSistema>[]): UsuarioSistema[] {
  const limpia = (Array.isArray(lista) ? lista : []).map(normalizarUsuario).filter(u => u.email || u.usuario);
  const idx = limpia.findIndex(u => u.email === EMAIL_AUTORIZADO || u.id === 'usr_superadmin_1');
  if (idx === -1) {
    limpia.unshift(crearDefaultSuperadmin());
  } else {
    limpia[idx].email = limpia[idx].email || EMAIL_AUTORIZADO;
    limpia[idx].usuario = limpia[idx].usuario || 'cristian.admin@acap.com';
    if (!limpia.some(u => u.rol === 'SUPERADMIN' && u.activo)) {
      limpia[idx].rol = 'SUPERADMIN';
      limpia[idx].activo = true;
      limpia[idx].permisos = { ...PERMISOS_PRESETS.SUPERADMIN };
    }
  }
  return limpia;
}

export async function sha256(str: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export type VistaId =
  | 'facturas' | 'pazysalvo' | 'productos' | 'historial' | 'ia'
  | 'acap' | 'acap-pazysalvo' | 'acap-productos' | 'acap-historial' | 'acap-ia';

export function obtenerPrimeraVistaPermitida(u: UsuarioSistema | null): VistaId {
  if (!u || u.rol === 'SUPERADMIN') return 'facturas';
  const p = u.permisos;
  const orden: [PermisoClave, PermisoClave, VistaId][] = [
    ['lgc_acceso', 'lgc_facturas', 'facturas'],
    ['lgc_acceso', 'lgc_pazysalvo', 'pazysalvo'],
    ['lgc_acceso', 'lgc_productos', 'productos'],
    ['lgc_acceso', 'lgc_historial', 'historial'],
    ['lgc_acceso', 'lgc_ia', 'ia'],
    ['acap_acceso', 'acap_facturas', 'acap'],
    ['acap_acceso', 'acap_pazysalvo', 'acap-pazysalvo'],
    ['acap_acceso', 'acap_productos', 'acap-productos'],
    ['acap_acceso', 'acap_historial', 'acap-historial'],
    ['acap_acceso', 'acap_ia', 'acap-ia'],
  ];
  for (const [reqEmp, reqMod, vista] of orden) {
    if (p[reqEmp] && p[reqMod]) return vista;
  }
  if (p.lgc_acceso) return 'facturas';
  if (p.acap_acceso) return 'acap';
  return 'facturas';
}
