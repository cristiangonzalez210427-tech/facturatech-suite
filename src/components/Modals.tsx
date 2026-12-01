import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  CheckCircle2,
  Clock,
  Cloud,
  Edit3,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  EMAIL_AUTORIZADO,
  normalizarUsuario,
  PERMISOS_CLAVES,
  PERMISOS_PRESETS,
  PermisoClave,
  PermisosMap,
  RolUsuario,
  SESSION_WARN_MS,
  sha256,
  UsuarioSistema,
  validarPasswordFuerte,
} from '../lib/auth';
import { DEFAULT_SUPABASE_KEY, DEFAULT_SUPABASE_URL } from '../lib/supabase';

export const ToastContainer: React.FC = () => {
  const { toasts } = useApp();
  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm pointer-events-none">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            className={`px-4 py-3 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2.5 pointer-events-auto ${
              t.type === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : t.type === 'warning'
                  ? 'bg-amber-500 text-white border-amber-600'
                  : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export const SessionTimeoutModal: React.FC = () => {
  const { timeoutModalVisible, timeoutRemainingMs, extenderSesionActiva, cerrarSesionInmediata } = useApp();
  const totalSec = Math.max(0, Math.ceil(timeoutRemainingMs / 1000));
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  const pct = Math.max(0, Math.min(100, (timeoutRemainingMs / SESSION_WARN_MS) * 100));

  return (
    <AnimatePresence>
      {timeoutModalVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.93, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.93, y: 12 }}
            className="bg-white rounded-2xl w-full max-w-[430px] p-7 shadow-2xl border border-slate-200 text-center"
          >
            <div className="w-14 h-14 mx-auto mb-3.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center">
              <Clock className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mb-1.5">Sesión por expirar por inactividad</h3>
            <p className="text-[13px] text-slate-600 mb-4 leading-relaxed">
              Llevas <strong>5 minutos</strong> sin actividad. Por seguridad, tu sesión se cerrará automáticamente en:
            </p>
            <div className="text-4xl font-black text-amber-700 tabular-nums tracking-wider mb-3">
              {mm}:{ss}
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200 mb-5">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-red-600 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={cerrarSesionInmediata}
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition"
              >
                Cerrar sesión ahora
              </button>
              <button
                type="button"
                onClick={extenderSesionActiva}
                className="flex-[1.3] py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-sm transition"
              >
                Continuar conectado
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const ChangePasswordModal: React.FC = () => {
  const { modalMiClaveOpen, setModalMiClaveOpen, usuarioActual, actualizarClavePropia } = useApp();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [conf, setConf] = useState('');
  const [err, setErr] = useState('');

  const cerrar = () => {
    setActual(''); setNueva(''); setConf(''); setErr('');
    setModalMiClaveOpen(false);
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!actual || !nueva || !conf) { setErr('Completa todos los campos.'); return; }
    if (nueva !== conf) { setErr('La confirmación no coincide con la nueva contraseña.'); return; }
    const res = await actualizarClavePropia(actual, nueva);
    if (!res.ok) setErr(res.error || 'Error actualizando contraseña.');
    else cerrar();
  };

  return (
    <AnimatePresence>
      {modalMiClaveOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.form
            onSubmit={guardar}
            initial={{ scale: 0.94, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 10 }}
            className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base">
                <KeyRound className="w-5 h-5 text-amber-600" /> Cambiar Mi Contraseña
              </div>
              <button type="button" onClick={cerrar} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Usuario activo: <strong>{usuarioActual?.nombre}</strong> ({usuarioActual?.email})
            </p>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contraseña actual</label>
                <input type="password" value={actual} onChange={e => setActual(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nueva contraseña <span className="font-normal text-slate-500">(8+ chars, mayúscula, número y símbolo)</span>
                </label>
                <input type="password" value={nueva} onChange={e => setNueva(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Confirmar nueva contraseña</label>
                <input type="password" value={conf} onChange={e => setConf(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm" />
              </div>
            </div>
            {err && <div className="mb-3 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 p-2.5 rounded-xl">{err}</div>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={cerrar} className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">Cancelar</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">Actualizar Contraseña</button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const SupabaseModal: React.FC = () => {
  const { modalSupabaseOpen, setModalSupabaseOpen, guardarConfigSupabase } = useApp();
  const [url, setUrl] = useState(() => localStorage.getItem('lgc_supabase_url') || DEFAULT_SUPABASE_URL);
  const [key, setKey] = useState(() => localStorage.getItem('lgc_supabase_key') || DEFAULT_SUPABASE_KEY);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const probar = async () => {
    setLoading(true);
    const res = await guardarConfigSupabase(url, key);
    setStatus(res);
    setLoading(false);
  };

  return (
    <AnimatePresence>
      {modalSupabaseOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.94, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 10 }}
            className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 font-extrabold text-base text-slate-900">
                <Cloud className="w-5 h-5 text-emerald-600" /> Nube en Tiempo Real (Supabase)
              </div>
              <button type="button" onClick={() => setModalSupabaseOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Sincroniza usuarios, permisos, productos e historiales de La Gran Cosecha y ACAP entre todos tus dispositivos.
            </p>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Supabase Project URL</label>
                <input type="text" value={url} onChange={e => setUrl(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Supabase Anon / Public Key</label>
                <input type="password" value={key} onChange={e => setKey(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono" />
              </div>
            </div>
            {status && (
              <div className={`mb-3 text-xs font-semibold p-2.5 rounded-xl border ${status.ok ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                {status.msg}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalSupabaseOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">Cerrar</button>
              <button type="button" disabled={loading} onClick={probar} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                {loading ? 'Sincronizando...' : 'Probar y Sincronizar Ahora'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const UsersModal: React.FC = () => {
  const { modalUsuariosOpen, setModalUsuariosOpen, usuariosSistema, guardarUsuarios, usuarioActual, toast } = useApp();
  const [editId, setEditId] = useState('');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<RolUsuario>('OPERADOR');
  const [activo, setActivo] = useState(true);
  const [permisos, setPermisos] = useState<PermisosMap>({ ...PERMISOS_PRESETS.OPERADOR });
  const [err, setErr] = useState('');

  const limpiar = () => {
    setEditId(''); setNombre(''); setEmail(''); setUsuario(''); setPassword('');
    setRol('OPERADOR'); setActivo(true); setPermisos({ ...PERMISOS_PRESETS.OPERADOR }); setErr('');
  };

  const cargarUsuario = (u: UsuarioSistema) => {
    setEditId(u.id);
    setNombre(u.nombre);
    setEmail(u.email);
    setUsuario(u.usuario);
    setPassword('');
    setRol(u.rol);
    setActivo(u.activo);
    setPermisos({ ...u.permisos });
    setErr('');
  };

  const cambiarRol = (nuevoRol: RolUsuario) => {
    setRol(nuevoRol);
    setPermisos({ ...PERMISOS_PRESETS[nuevoRol] });
  };

  const togglePerm = (k: PermisoClave) => {
    setPermisos(prev => ({ ...prev, [k]: !prev[k] }));
  };

  const guardar = async () => {
    setErr('');
    const nom = nombre.trim();
    const mail = email.trim().toLowerCase();
    const alias = usuario.trim().toLowerCase();
    if (!nom || !mail) { setErr('Nombre completo y correo son obligatorios.'); return; }
    if (!editId && !password) { setErr('Asigna una contraseña segura.'); return; }
    if (password) {
      const pol = validarPasswordFuerte(password);
      if (!pol.ok) { setErr(pol.error || 'Contraseña insegura.'); return; }
    }

    const dup = usuariosSistema.find(u => u.id !== editId && (u.email === mail || (alias && (u.usuario === alias || u.email === alias))));
    if (dup) { setErr(`Ya existe un usuario con ese correo/alias (${dup.email}).`); return; }

    const passHash = password ? await sha256(password) : undefined;
    const permsFinal = { ...permisos };
    if (rol === 'SUPERADMIN') PERMISOS_CLAVES.forEach(k => { permsFinal[k] = true; });

    if (editId) {
      const prev = usuariosSistema.find(u => u.id === editId);
      if (!prev) return;
      const otrosSuper = usuariosSistema.filter(u => u.id !== editId && u.rol === 'SUPERADMIN' && u.activo);
      if (prev.rol === 'SUPERADMIN' && (rol !== 'SUPERADMIN' || !activo) && !otrosSuper.length) {
        setErr('Debe existir al menos un SUPERADMIN activo.');
        return;
      }
      const next = usuariosSistema.map(u =>
        u.id === editId
          ? normalizarUsuario({ ...u, nombre: nom, email: mail, usuario: alias, rol, activo, permisos: permsFinal, passHash: passHash || u.passHash })
          : u
      );
      guardarUsuarios(next);
    } else {
      const nuevo = normalizarUsuario({
        id: `usr_${Date.now()}`,
        nombre: nom, email: mail, usuario: alias, rol, activo, permisos: permsFinal, passHash,
      });
      guardarUsuarios([...usuariosSistema, nuevo]);
    }
    toast('Usuario guardado y sincronizado en la nube', 'success');
    limpiar();
  };

  const resetClaveRapida = async (u: UsuarioSistema) => {
    const nueva = prompt(`Nueva contraseña segura para ${u.nombre} (${u.email}) — 8+ chars, mayúscula, número y símbolo:`);
    if (nueva === null) return;
    const pol = validarPasswordFuerte(nueva);
    if (!pol.ok) { toast(pol.error || 'Contraseña insegura.', 'error'); return; }
    const h = await sha256(nueva);
    guardarUsuarios(usuariosSistema.map(x => x.id === u.id ? { ...x, passHash: h } : x));
    toast(`Contraseña actualizada para ${u.nombre}`, 'success');
  };

  const toggleActivo = (u: UsuarioSistema) => {
    if (u.id === usuarioActual?.id && u.activo) { toast('No puedes desactivar tu propio usuario.', 'warning'); return; }
    const otrosSuper = usuariosSistema.filter(x => x.id !== u.id && x.rol === 'SUPERADMIN' && x.activo);
    if (u.rol === 'SUPERADMIN' && u.activo && !otrosSuper.length) { toast('Debe haber al menos un SUPERADMIN activo.', 'error'); return; }
    guardarUsuarios(usuariosSistema.map(x => x.id === u.id ? { ...x, activo: !x.activo } : x));
  };

  const eliminar = (u: UsuarioSistema) => {
    if (u.id === 'usr_superadmin_1' || u.email === EMAIL_AUTORIZADO) { toast('El Superadmin principal no se puede eliminar.', 'warning'); return; }
    if (u.id === usuarioActual?.id) { toast('No puedes eliminar el usuario en sesión.', 'warning'); return; }
    if (!confirm(`¿Eliminar a "${u.nombre}" (${u.email})?`)) return;
    guardarUsuarios(usuariosSistema.filter(x => x.id !== u.id));
    toast('Usuario eliminado', 'info');
  };

  const labelsLgc: [PermisoClave, string][] = [
    ['lgc_acceso', 'Ver pestaña La Gran Cosecha'],
    ['lgc_facturas', '1. Facturador FacturaTech'],
    ['lgc_pazysalvo', '2. Crear Paz y Salvo LGC'],
    ['lgc_productos', '3. Productos LGC'],
    ['lgc_historial', '4. Historial LGC'],
    ['lgc_ia', '✨ Copiloto IA (Gemini)'],
  ];

  const labelsAcap: [PermisoClave, string][] = [
    ['acap_acceso', 'Ver pestaña ACAP'],
    ['acap_facturas', '1. Facturador Siigo'],
    ['acap_pazysalvo', '2. Paz y Salvo ACAP'],
    ['acap_productos', '3. Productos ACAP'],
    ['acap_historial', '4. Historial ACAP'],
    ['acap_ia', '✨ Copiloto IA ACAP'],
    ['gestion_usuarios', '👥 Gestionar Usuarios'],
    ['config_nube', '☁ Configurar Supabase'],
  ];

  return (
    <AnimatePresence>
      {modalUsuariosOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ scale: 0.95, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 12 }}
            className="bg-white rounded-2xl w-full max-w-5xl p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 m-0">
                  <Users className="w-5 h-5 text-blue-600" /> Gestión de Usuarios, Roles y Permisos
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-0">
                  Crea usuarios, asigna empresas/módulos exactos y cambia contraseñas (sincronizado en la nube).
                </p>
              </div>
              <button type="button" onClick={() => setModalUsuariosOpen(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.95fr] gap-5 items-start">
              {/* Lista */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold text-slate-700">Usuarios ({usuariosSistema.length})</span>
                  <button type="button" onClick={limpiar} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Nuevo Usuario
                  </button>
                </div>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="p-2.5">Usuario</th>
                        <th className="p-2.5">Rol / Estado</th>
                        <th className="p-2.5">Empresas</th>
                        <th className="p-2.5 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usuariosSistema.map(u => (
                        <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                          <td className="p-2.5">
                            <div className="font-bold text-slate-900">{u.nombre}</div>
                            <div className="text-[11px] text-slate-500">{u.email}</div>
                            {u.usuario && <div className="text-[10.5px] text-emerald-700 font-medium">Alias: {u.usuario}</div>}
                          </td>
                          <td className="p-2.5">
                            <div className="font-extrabold text-[11px] text-slate-800">{u.rol}</div>
                            <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${u.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                              {u.activo ? 'ACTIVO' : 'INACTIVO'}
                            </span>
                          </td>
                          <td className="p-2.5">
                            <div className="flex flex-wrap gap-1">
                              {u.permisos.lgc_acceso && <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">LGC</span>}
                              {u.permisos.acap_acceso && <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 text-[10px] font-bold">ACAP</span>}
                              {u.permisos.gestion_usuarios && <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">Admin</span>}
                            </div>
                          </td>
                          <td className="p-2.5 text-right whitespace-nowrap space-x-1">
                            <button type="button" onClick={() => cargarUsuario(u)} title="Editar" className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => resetClaveRapida(u)} title="Cambiar contraseña" className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer"><KeyRound className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => toggleActivo(u)} title="Activar/Desactivar" className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer">
                              {u.activo ? <PauseCircle className="w-3.5 h-3.5" /> : <PlayCircle className="w-3.5 h-3.5" />}
                            </button>
                            {u.id !== 'usr_superadmin_1' && u.email !== EMAIL_AUTORIZADO && (
                              <button type="button" onClick={() => eliminar(u)} title="Eliminar" className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Formulario */}
              <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4">
                <h4 className="text-sm font-extrabold text-emerald-800 mb-3">
                  {editId ? `✏️ Editando: ${nombre}` : '➕ Crear Nuevo Usuario'}
                </h4>
                <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nombre completo *</label>
                    <input type="text" value={nombre} onChange={e => setNombre(e.target.value)} placeholder="María Pérez" className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Rol base</label>
                    <select value={rol} onChange={e => cambiarRol(e.target.value as RolUsuario)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold">
                      <option value="SUPERADMIN">SUPERADMIN</option>
                      <option value="ADMIN">ADMIN (Sin usuarios)</option>
                      <option value="OPERADOR">OPERADOR (LGC + ACAP)</option>
                      <option value="OPERADOR_LGC">SOLO LA GRAN COSECHA</option>
                      <option value="OPERADOR_ACAP">SOLO ACAP (Siigo)</option>
                      <option value="SOLO_LECTURA">CONSULTA / HISTORIAL</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Correo electrónico *</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="usuario@empresa.com" className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Usuario / Alias</label>
                    <input type="text" value={usuario} onChange={e => setUsuario(e.target.value)} placeholder="maria.acap" className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs" />
                  </div>
                </div>

                <div className="grid grid-cols-[1fr_auto] gap-2.5 items-end mb-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Contraseña <span className="font-normal text-slate-500">{editId ? '(opcional para cambiar)' : '(obligatoria)'}</span>
                    </label>
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Mín. 8 chars, Mayúscula, # y símbolo" className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs" />
                  </div>
                  <label className="flex items-center gap-1.5 bg-white border border-slate-300 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">
                    <input type="checkbox" checked={activo} onChange={e => setActivo(e.target.checked)} className="accent-emerald-600" /> Activo
                  </label>
                </div>

                <div className="text-[11px] font-extrabold text-slate-800 mb-1.5">Permisos granulares:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-1">
                    <div className="text-[10.5px] font-extrabold text-emerald-800 uppercase mb-1">La Gran Cosecha</div>
                    {labelsLgc.map(([k, lbl]) => (
                      <label key={k} className="flex items-center gap-1.5 text-[11.5px] text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={!!permisos[k]} onChange={() => togglePerm(k)} className="accent-emerald-600" />
                        <span>{lbl}</span>
                      </label>
                    ))}
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-1">
                    <div className="text-[10.5px] font-extrabold text-teal-800 uppercase mb-1">ACAP & Sistema</div>
                    {labelsAcap.map(([k, lbl]) => (
                      <label key={k} className="flex items-center gap-1.5 text-[11.5px] text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={!!permisos[k]} onChange={() => togglePerm(k)} className="accent-teal-600" />
                        <span>{lbl}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {err && <div className="mb-2.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 p-2 rounded-lg">{err}</div>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={limpiar} className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer">Limpiar</button>
                  <button type="button" onClick={guardar} className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">Guardar Usuario</button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const ClientesDirectorioModal: React.FC = () => {
  const {
    clientesModalOpen,
    setClientesModalOpen,
    clientesDirectorio,
    guardarClienteDirectorio,
    eliminarClienteDirectorio,
    restaurarClientesBase,
  } = useApp();

  const [busqueda, setBusqueda] = useState('');
  const [nitForm, setNitForm] = useState('');
  const [nombreForm, setNombreForm] = useState('');

  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = norm(busqueda.trim());

  const entries = Object.entries(clientesDirectorio)
    .sort((a, b) => a[1].localeCompare(b[1], 'es'))
    .filter(([nit, nombre]) => !q || nit.includes(q) || norm(nombre).includes(q));

  const onSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nitForm.trim() || !nombreForm.trim()) return;
    guardarClienteDirectorio(nitForm, nombreForm);
    setNitForm('');
    setNombreForm('');
  };

  return (
    <AnimatePresence>
      {clientesModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            className="bg-white rounded-2xl w-full max-w-2xl p-6 shadow-2xl border border-slate-200 flex flex-col max-h-[88vh]"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 m-0">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  Directorio de Clientes y Asociaciones ({Object.keys(clientesDirectorio).length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-0">
                  Agrega o actualiza asociaciones/clientes por NIT para sugerirlos automáticamente al facturar.
                </p>
              </div>
              <button type="button" onClick={() => setClientesModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={onSave} className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-[150px_1fr_auto] gap-2 items-end">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">NIT *</label>
                <input
                  type="text"
                  value={nitForm}
                  onChange={e => setNitForm(e.target.value)}
                  placeholder="Ej: 800136100"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Razón Social / Asociación *</label>
                <input
                  type="text"
                  value={nombreForm}
                  onChange={e => setNombreForm(e.target.value)}
                  placeholder="Ej: ASOCIACION LOS OSITOS"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs uppercase"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer h-[30px]"
              >
                <Plus className="w-3.5 h-3.5" /> Guardar
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  placeholder="Buscar por nombre o NIT..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <button
                type="button"
                onClick={restaurarClientesBase}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                title="Restaurar todas las asociaciones base sin borrar las tuyas"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restaurar base
              </button>
            </div>

            <div className="mt-3 flex-1 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {entries.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">No hay coincidencias en el directorio.</div>
              ) : (
                entries.map(([nit, nombre]) => (
                  <div key={nit} className="px-3 py-2 flex items-center justify-between gap-3 hover:bg-slate-50 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-800 truncate">{nombre}</div>
                      <div className="text-[11px] font-mono text-emerald-700">NIT {nit}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => { setNitForm(nit); setNombreForm(nombre); }}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                        title="Editar"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminarClienteDirectorio(nit)}
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const AuditLogModal: React.FC = () => {
  const { modalAuditOpen, setModalAuditOpen, auditLogs, authMode, usuarioActual } = useApp();
  const [filtro, setFiltro] = useState('');

  if (usuarioActual?.rol !== 'SUPERADMIN') return null;

  const q = filtro.trim().toLowerCase();
  const filtrados = auditLogs.filter(
    l =>
      !q ||
      l.email.toLowerCase().includes(q) ||
      l.accion.toLowerCase().includes(q) ||
      l.detalle.toLowerCase().includes(q)
  );

  const badgeClass = (accion: string) => {
    if (accion === 'LOGIN_OK') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (accion === 'LOGIN_FAIL' || accion === 'LOGIN_BLOQUEADO') return 'bg-red-50 text-red-700 border-red-200';
    if (accion === 'CAMBIO_CLAVE' || accion === 'USUARIOS_MODIFICADOS') return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <AnimatePresence>
      {modalAuditOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            className="bg-white rounded-2xl w-full max-w-3xl p-6 shadow-2xl border border-slate-200 flex flex-col max-h-[88vh]"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 m-0">
                  <ShieldAlert className="w-4 h-4 text-emerald-600" />
                  Bitácora de Seguridad y Accesos ({auditLogs.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-0">
                  Estado actual de sesión:{' '}
                  <strong className={authMode === 'supabase_auth' ? 'text-emerald-700' : 'text-amber-700'}>
                    {authMode === 'supabase_auth'
                      ? 'Supabase Auth (JWT Verificado)'
                      : 'Validación Local (ejecuta supabase_seguridad_rls.sql + Auth)'}
                  </strong>
                </p>
              </div>
              <button type="button" onClick={() => setModalAuditOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filtro}
                onChange={e => setFiltro(e.target.value)}
                placeholder="Filtrar por usuario, evento o detalle..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="mt-3 flex-1 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {filtrados.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">Sin eventos registrados.</div>
              ) : (
                filtrados.map(item => (
                  <div key={item.id} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${badgeClass(item.accion)}`}>
                          {item.accion}
                        </span>
                        <span className="font-bold text-slate-800">{item.email}</span>
                        {item.dispositivo && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                            {item.dispositivo}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1">{item.detalle}</div>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 shrink-0">
                      {new Date(item.fecha).toLocaleString('es-CO')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
