import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, Eye, EyeOff, Lock, Mail, Moon, ShieldAlert, ShieldCheck, Sprout, Sun } from 'lucide-react';
import { LGC_MASCOTA_BASE64 } from '../data/assets';
import { useApp } from '../context/AppContext';
import { obtenerEstadoBloqueoLogin } from '../lib/auth';

export const LoginScreen: React.FC = () => {
  const { iniciarSesion, loginError, setLoginError, darkMode, toggleDarkMode } = useApp();
  const [identificador, setIdentificador] = useState(() => localStorage.getItem('lgc_remember_email') || '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const h = now.getHours();
  const saludo = h < 12 ? '¡Buenos días!' : h < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const mesesCorto = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaStr = `${dias[now.getDay()]}, ${now.getDate()} de ${mesesCorto[now.getMonth()]}`;
  const semanaMes = Math.min(5, Math.ceil(now.getDate() / 7));
  const pad = (n: number) => String(n).padStart(2, '0');
  const horaStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const bloqueo = obtenerEstadoBloqueoLogin();
  const blqSegs = Math.ceil(bloqueo.remainingMs / 1000);
  const blqStr = `${pad(Math.floor(blqSegs / 60))}:${pad(blqSegs % 60)}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await iniciarSesion(identificador, password, remember);
    setSubmitting(false);
  };

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-start md:justify-center px-4 pt-5 pb-12"
      style={{
        background: darkMode
          ? 'radial-gradient(circle at 14% 20%, rgba(16, 185, 129, 0.14) 0%, transparent 45%), #0f172a'
          : 'radial-gradient(circle at 14% 20%, rgba(209, 250, 229, 0.42) 0%, transparent 42%), radial-gradient(circle at 86% 84%, rgba(220, 252, 231, 0.36) 0%, transparent 44%), #f7faf9',
      }}
    >
      <button
        type="button"
        onClick={toggleDarkMode}
        className="fixed top-4 right-4 z-50 p-2.5 rounded-full bg-white border border-slate-200 shadow-sm text-slate-600 hover:text-slate-900 cursor-pointer transition"
        title={darkMode ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
      >
        {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
      </button>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="inline-flex items-center gap-2 bg-white border border-slate-200/80 rounded-full px-4 py-1.5 mb-4 shadow-sm text-xs text-slate-700 font-medium"
      >
        <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <Sprout className="w-3 h-3" />
        </span>
        <span>
          <strong className="font-bold">{saludo}</strong> &nbsp;·&nbsp; {fechaStr}
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="bg-white rounded-[20px] w-full max-w-[760px] grid grid-cols-1 md:grid-cols-[0.92fr_1.08fr] overflow-hidden shadow-[0_20px_50px_-16px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/80 dark:ring-slate-700/80"
      >
        {/* Panel Izquierdo */}
        <div
          className={`border-b md:border-b-0 md:border-r px-5 py-4 md:px-6 md:py-6 flex flex-col items-center justify-between text-center ${
            darkMode ? 'border-slate-700/80' : 'border-emerald-100/80'
          }`}
          style={{
            background: darkMode
              ? 'linear-gradient(180deg, #13202a 0%, #162231 58%, #111b27 100%)'
              : 'linear-gradient(180deg, #f2faf5 0%, #f7fcf9 58%, #eff8f2 100%)',
          }}
        >
          <div className="flex flex-col items-center">
            <div className="text-[21px] font-bold text-amber-600 leading-tight font-serif italic">La Gran</div>
            <div className="text-[30px] font-black text-emerald-600 leading-none tracking-tight mb-2">Cosecha</div>
            <div className="bg-red-600 text-white text-[9px] font-extrabold tracking-wider px-3.5 py-1 rounded-full shadow-sm">
              ALIMENTOS FRESCOS TODOS LOS DÍAS
            </div>
          </div>

          <div className="relative bg-white border border-slate-200/90 rounded-xl px-4 py-2 my-2 md:my-3 max-w-[245px] text-[11.5px] font-semibold text-slate-700 shadow-xs">
            {saludo} ¿Listo para una gran cosecha? 🌾
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white border-r border-b border-slate-200/90 rotate-45" />
          </div>

          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
            className={`w-28 h-28 md:w-44 md:h-44 rounded-full flex items-center justify-center my-1 overflow-hidden ${
              darkMode ? 'bg-emerald-50/95 ring-4 ring-emerald-400/20 shadow-lg' : ''
            }`}
            style={
              darkMode
                ? undefined
                : { background: 'radial-gradient(circle, rgba(220,252,231,0.5) 0%, rgba(255,255,255,0) 70%)' }
            }
          >
            <img
              src={LGC_MASCOTA_BASE64}
              alt="Mascota La Gran Cosecha"
              className="h-[108px] md:h-[172px] w-auto object-contain mix-blend-multiply"
            />
          </motion.div>

          <div className="w-full bg-white border border-slate-200/80 rounded-full px-3.5 py-1.5 flex items-center justify-between text-[11px] text-slate-600 shadow-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              <strong className="text-slate-800">Semana {semanaMes} / 5</strong> · Ciclo Minuta
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-slate-600">
              <Clock className="w-3 h-3" />
              {horaStr}
            </span>
          </div>
        </div>

        {/* Panel Derecho */}
        <form onSubmit={handleSubmit} className="p-7 sm:p-8 flex flex-col justify-center bg-white">
          <div className="flex items-start justify-between gap-2 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-[19px] font-extrabold text-slate-900 leading-tight m-0">Iniciar Sesión</h2>
                <p className="text-[11.5px] text-slate-500 mt-0.5 mb-0">Ingresa tus credenciales para continuar</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 text-slate-700 rounded-full px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap">
              <Lock className="w-3 h-3" />
              LGC · ACAP
            </span>
          </div>

          <div className="mb-4">
            <label htmlFor="loginEmail" className="block text-xs font-bold text-slate-700 mb-1.5">
              Correo electrónico o usuario
            </label>
            <div className="relative flex items-center bg-slate-100 border border-slate-200 rounded-xl focus-within:border-emerald-600 focus-within:bg-white focus-within:ring-3 focus-within:ring-emerald-500/15 transition">
              <Mail className="w-4 h-4 text-slate-500 ml-3 shrink-0" />
              <input
                id="loginEmail"
                name="username"
                type="text"
                value={identificador}
                onChange={e => { setIdentificador(e.target.value); if (loginError) setLoginError(''); }}
                placeholder="Ingresa tu correo o usuario"
                autoComplete="username"
                spellCheck={false}
                className="w-full bg-transparent border-0 px-2.5 py-2.5 text-sm text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="loginPassword" className="block text-xs font-bold text-slate-700 mb-1.5">
              Contraseña de acceso
            </label>
            <div className="relative flex items-center bg-slate-100 border border-slate-200 rounded-xl focus-within:border-emerald-600 focus-within:bg-white focus-within:ring-3 focus-within:ring-emerald-500/15 transition">
              <Lock className="w-4 h-4 text-slate-500 ml-3 shrink-0" />
              <input
                id="loginPassword"
                name="password"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => { setPassword(e.target.value); if (loginError) setLoginError(''); }}
                placeholder="Ingresa tu contraseña"
                autoComplete="current-password"
                className="w-full bg-transparent border-0 pl-2.5 pr-10 py-2.5 text-sm text-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass(v => !v)}
                className="absolute right-2 p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition"
                title="Mostrar / ocultar contraseña"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 font-medium cursor-pointer mb-5 select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={e => setRemember(e.target.checked)}
              className="w-4 h-4 accent-emerald-700 rounded cursor-pointer"
            />
            <span>Recordar mi usuario (sesión se cierra al cerrar la pestaña)</span>
          </label>

          {bloqueo.bloqueado && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-3 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-300 px-3 py-2.5 rounded-xl flex items-center gap-2"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
              <span>Acceso bloqueado temporalmente por seguridad ({blqStr})</span>
            </motion.div>
          )}

          {loginError && !bloqueo.bloqueado && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-3 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 px-3 py-2.5 rounded-xl"
            >
              {loginError}
            </motion.div>
          )}

          <button
            type="submit"
            disabled={submitting || bloqueo.bloqueado}
            className="w-full bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white font-bold text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-700/25 transition cursor-pointer disabled:opacity-60"
          >
            <span>
              {bloqueo.bloqueado
                ? `Bloqueado (${blqStr})`
                : (submitting ? 'Verificando...' : 'Ingresar al Sistema')}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </motion.div>
    </div>
  );
};
