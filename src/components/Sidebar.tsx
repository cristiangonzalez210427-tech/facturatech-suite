import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  FileCheck2,
  FileSpreadsheet,
  History,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  Package,
  ShieldAlert,
  Sprout,
  Sun,
  Users,
  Wheat,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PermisoClave, VistaId } from '../lib/auth';

export const Sidebar: React.FC = () => {
  const {
    empresaActiva,
    vistaActiva,
    seleccionarEmpresa,
    mostrarVista,
    usuarioActual,
    tienePermiso,
    cerrarSesionManual,
    setModalUsuariosOpen,
    setModalMiClaveOpen,
    setModalSupabaseOpen,
    setClientesModalOpen,
    setModalAuditOpen,
    clientesDirectorio,
    authMode,
    auditLogs,
    cloudStatus,
    directorioLgc,
    historialLgc,
    facturasAcap,
    listaPysAcap,
    directorioAcap,
    historialAcap,
    darkMode,
    toggleDarkMode,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const h = now.getHours();
  const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const fechaLive = `${dias[now.getDay()]}, ${now.getDate()} ${meses[now.getMonth()]}`;
  const pad = (n: number) => String(n).padStart(2, '0');
  const horaLive = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  const navLgc: { id: VistaId; label: string; perm: PermisoClave; icon: React.ReactNode; badge?: number }[] = [
    { id: 'facturas', label: 'Facturador FacturaTech', perm: 'lgc_facturas', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'pazysalvo', label: 'Crear Paz y Salvo', perm: 'lgc_pazysalvo', icon: <FileCheck2 className="w-4 h-4" /> },
    { id: 'productos', label: 'Productos LGC', perm: 'lgc_productos', icon: <Package className="w-4 h-4" />, badge: directorioLgc.length },
    { id: 'historial', label: 'Historial LGC', perm: 'lgc_historial', icon: <History className="w-4 h-4" />, badge: historialLgc.length },
  ];

  const navAcap: { id: VistaId; label: string; perm: PermisoClave; icon: React.ReactNode; badge?: number }[] = [
    { id: 'acap', label: 'Facturador Siigo', perm: 'acap_facturas', icon: <Sprout className="w-4 h-4" />, badge: facturasAcap.length },
    { id: 'acap-pazysalvo', label: 'Paz y Salvo ACAP', perm: 'acap_pazysalvo', icon: <FileCheck2 className="w-4 h-4" />, badge: listaPysAcap.length },
    { id: 'acap-productos', label: 'Productos ACAP', perm: 'acap_productos', icon: <Package className="w-4 h-4" />, badge: directorioAcap.length },
    { id: 'acap-historial', label: 'Historial ACAP', perm: 'acap_historial', icon: <History className="w-4 h-4" />, badge: historialAcap.length },
  ];

  const activeNav = empresaActiva === 'acap' ? navAcap : navLgc;
  const reqEmpPerm: PermisoClave = empresaActiva === 'acap' ? 'acap_acceso' : 'lgc_acceso';

  const renderSidebarContent = (isMobile: boolean) => {
    const isCollapsed = isMobile ? false : collapsed;
    const layoutSuffix = isMobile ? 'mobile' : 'desktop';
    return (
      <>
        <div>
          {/* Brand Header */}
          <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            {!isCollapsed ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/30 shrink-0">
                  <Wheat className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-extrabold text-slate-900 truncate leading-tight">
                    La Gran Cosecha ERP
                  </div>
                  <div className="text-[10.5px] font-semibold text-emerald-700 truncate">
                    {empresaActiva === 'acap' ? 'Asociación ACAP · Siigo' : 'FacturaTech · Paz y Salvo'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-9 h-9 mx-auto rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                <Wheat className="w-5 h-5" />
              </div>
            )}

            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="w-7 h-7 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0"
                title="Cerrar menú"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed(c => !c)}
                className="w-7 h-7 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0"
                title={isCollapsed ? 'Expandir menú' : 'Contraer menú'}
              >
                {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            )}
          </div>

          {/* Live Greeting & Clock Widget */}
          {!isCollapsed && (
            <div className="mx-3 mt-3 p-3 rounded-2xl bg-slate-50/90 border border-slate-200/70">
              <div className="flex items-center justify-between gap-1 text-[11.5px] font-bold text-slate-800">
                <span className="truncate">
                  ☀️ {saludo}, <span className="text-emerald-700">{usuarioActual?.nombre.split(' ')[0] || 'ADMIN'}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9.5px] font-extrabold shrink-0">
                  {usuarioActual?.rol || 'USER'}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span>📅 {fechaLive}</span>
                <span className="font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {horaLive}
                </span>
              </div>
            </div>
          )}

          {/* Empresa Switcher */}
          <div className="px-3 mt-4">
            {!isCollapsed && (
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1 mb-1.5">
                Empresa Activa
              </div>
            )}
            <div className={`bg-slate-100 p-1 rounded-xl grid ${isCollapsed ? 'grid-cols-1 gap-1' : 'grid-cols-2 gap-1'}`}>
              {tienePermiso('lgc_acceso') && (
                <button
                  type="button"
                  onClick={() => { seleccionarEmpresa('lgc'); if (isMobile) setMobileOpen(false); }}
                  className={`relative py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    empresaActiva === 'lgc' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="LA GRAN COSECHA AJ SAS"
                >
                  {empresaActiva === 'lgc' && (
                    <motion.span
                      layoutId={`empresaPill-${layoutSuffix}`}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-emerald-600 rounded-lg shadow-xs"
                    />
                  )}
                  <Wheat className="w-3.5 h-3.5 relative z-10 shrink-0" />
                  {!isCollapsed && <span className="relative z-10 truncate">Cosecha</span>}
                </button>
              )}

              {tienePermiso('acap_acceso') && (
                <button
                  type="button"
                  onClick={() => { seleccionarEmpresa('acap'); if (isMobile) setMobileOpen(false); }}
                  className={`relative py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    empresaActiva === 'acap' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="ACAP (Siigo · Fruver)"
                >
                  {empresaActiva === 'acap' && (
                    <motion.span
                      layoutId={`empresaPill-${layoutSuffix}`}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-teal-600 rounded-lg shadow-xs"
                    />
                  )}
                  <Sprout className="w-3.5 h-3.5 relative z-10 shrink-0" />
                  {!isCollapsed && <span className="relative z-10 truncate">ACAP</span>}
                </button>
              )}
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-3 mt-5 space-y-1">
            {!isCollapsed && (
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1 mb-1.5">
                {empresaActiva === 'acap' ? 'Módulos ACAP · Siigo' : 'Operación Cosecha'}
              </div>
            )}

            {activeNav.map(item => {
              if (!tienePermiso(reqEmpPerm) || !tienePermiso(item.perm)) return null;
              const active = vistaActiva === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { mostrarVista(item.id); if (isMobile) setMobileOpen(false); }}
                  title={item.label}
                  className={`relative w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[12.5px] font-semibold transition cursor-pointer ${
                    active
                      ? (empresaActiva === 'acap' ? 'text-teal-900 bg-teal-50/90 border border-teal-200/80' : 'text-emerald-900 bg-emerald-50/90 border border-emerald-200/80')
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={active ? (empresaActiva === 'acap' ? 'text-teal-700' : 'text-emerald-700') : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>

                  {!isCollapsed && item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                        active ? 'bg-white text-emerald-800 shadow-2xs' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Controls */}
        <div className="p-3 border-t border-slate-100 space-y-1.5 bg-slate-50/50">
          {tienePermiso('gestion_usuarios') && (
            <button
              type="button"
              onClick={() => { setModalUsuariosOpen(true); if (isMobile) setMobileOpen(false); }}
              title="Usuarios y Permisos"
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200/70 transition cursor-pointer"
            >
              <Users className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Usuarios y Permisos</span>}
            </button>
          )}

          <div className={`grid ${isCollapsed ? 'grid-cols-1 gap-1.5' : 'grid-cols-2 gap-1.5'}`}>
            <button
              type="button"
              onClick={() => { setModalMiClaveOpen(true); if (isMobile) setMobileOpen(false); }}
              title="Cambiar mi contraseña"
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[11.5px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/70 transition cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              {!isCollapsed && <span>Mi Clave</span>}
            </button>

            {tienePermiso('config_nube') && (
              <button
                type="button"
                onClick={() => { setModalSupabaseOpen(true); if (isMobile) setMobileOpen(false); }}
                title={authMode === 'supabase_auth' ? 'Supabase Auth JWT activo' : 'Estado de la Nube Supabase'}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[11.5px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
              >
                <Cloud className={`w-3.5 h-3.5 shrink-0 ${cloudStatus === 'connected' ? 'text-emerald-600' : 'text-amber-500'}`} />
                {!isCollapsed && <span>{authMode === 'supabase_auth' ? 'Auth JWT' : (cloudStatus === 'connected' ? 'Nube OK' : 'Nube')}</span>}
              </button>
            )}
          </div>

          {usuarioActual?.rol === 'SUPERADMIN' && (
            <button
              type="button"
              onClick={() => { setModalAuditOpen(true); if (isMobile) setMobileOpen(false); }}
              title="Bitácora de Seguridad y Accesos"
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span className="truncate">Auditoría Accesos</span>}
              </span>
              {!isCollapsed && (
                <span className="px-1.5 py-0.5 rounded-full bg-white text-indigo-700 text-[10px] font-extrabold shrink-0">
                  {auditLogs.length}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => { setClientesModalOpen(true); if (isMobile) setMobileOpen(false); }}
            title="Directorio de Clientes / Asociaciones"
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100/80 border border-emerald-200/70 transition cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Building2 className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">Directorio Clientes</span>}
            </span>
            {!isCollapsed && (
              <span className="px-1.5 py-0.5 rounded-full bg-white text-emerald-800 text-[10px] font-extrabold shrink-0">
                {Object.keys(clientesDirectorio).length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleDarkMode}
            title={darkMode ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-500 shrink-0" /> : <Moon className="w-4 h-4 text-slate-500 shrink-0" />}
            {!isCollapsed && <span>{darkMode ? 'Modo Claro' : 'Modo Oscuro'}</span>}
          </button>

          <button
            type="button"
            onClick={() => { if (confirm('¿Deseas cerrar la sesión segura?')) cerrarSesionManual(); }}
            title="Cerrar sesión"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200/80 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Cerrar Sesión</span>}
          </button>
        </div>
      </>
    );
  };

  return (
    <>
      {/* Mobile Header Bar */}
      <header className="lg:hidden sticky top-0 z-30 w-full bg-white border-b border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2 shadow-2xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            title="Abrir menú"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 truncate leading-tight">La Gran Cosecha ERP</div>
            <div className="text-[10px] font-bold text-emerald-700 truncate">
              {empresaActiva === 'acap' ? 'ACAP · Siigo' : 'Cosecha · FacturaTech'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleDarkMode}
          className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
          title={darkMode ? 'Modo Claro' : 'Modo Oscuro'}
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs lg:hidden flex"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            onClick={e => e.stopPropagation()}
            className="w-[280px] max-w-[85vw] bg-white h-full overflow-y-auto flex flex-col justify-between shadow-2xl border-r border-slate-200"
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:flex bg-white border-r border-slate-200/90 flex-col justify-between shrink-0 transition-all duration-300 select-none ${
          collapsed ? 'w-[78px]' : 'w-[272px]'
        } h-screen sticky top-0 z-30 shadow-[2px_0_16px_rgba(15,23,42,0.03)] overflow-y-auto`}
      >
        {renderSidebarContent(false)}
      </aside>
    </>
  );
};
