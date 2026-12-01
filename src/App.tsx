import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { FloatingCopilot } from './components/FloatingCopilot';
import { LoginScreen } from './components/LoginScreen';
import {
  AuditLogModal,
  ChangePasswordModal,
  ClientesDirectorioModal,
  SessionTimeoutModal,
  SupabaseModal,
  ToastContainer,
  UsersModal,
} from './components/Modals';
import { Sidebar } from './components/Sidebar';
import { AppProvider, useApp } from './context/AppContext';
import { AcapFacturador } from './pages/AcapFacturador';
import { AcapHistorial } from './pages/AcapHistorial';
import { AcapPazYSalvo } from './pages/AcapPazYSalvo';
import { AcapProductos } from './pages/AcapProductos';
import { LgcCopilotoIA } from './pages/LgcCopilotoIA';
import { LgcFacturador } from './pages/LgcFacturador';
import { LgcHistorial } from './pages/LgcHistorial';
import { LgcPazYSalvo } from './pages/LgcPazYSalvo';
import { LgcProductos } from './pages/LgcProductos';

const MainShell: React.FC = () => {
  const { usuarioActual, vistaActiva } = useApp();

  if (!usuarioActual) {
    return (
      <>
        <LoginScreen />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f8fafc] text-slate-900">
      <Sidebar />
      <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-7 max-w-[1320px] mx-auto w-full pb-20 lg:pb-7">
        <AnimatePresence mode="wait">
          {vistaActiva === 'facturas' && <LgcFacturador key="facturas" />}
          {vistaActiva === 'pazysalvo' && <LgcPazYSalvo key="pazysalvo" />}
          {vistaActiva === 'productos' && <LgcProductos key="productos" />}
          {vistaActiva === 'historial' && <LgcHistorial key="historial" />}
          {vistaActiva === 'ia' && <LgcCopilotoIA key="ia" modo="lgc" />}
          {vistaActiva === 'acap' && <AcapFacturador key="acap" />}
          {vistaActiva === 'acap-pazysalvo' && <AcapPazYSalvo key="acap-pazysalvo" />}
          {vistaActiva === 'acap-productos' && <AcapProductos key="acap-productos" />}
          {vistaActiva === 'acap-historial' && <AcapHistorial key="acap-historial" />}
          {vistaActiva === 'acap-ia' && <LgcCopilotoIA key="acap-ia" modo="acap" />}
        </AnimatePresence>
      </main>
      <UsersModal />
      <ChangePasswordModal />
      <SupabaseModal />
      <ClientesDirectorioModal />
      <AuditLogModal />
      <FloatingCopilot />
      <SessionTimeoutModal />
      <ToastContainer />
    </div>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <MainShell />
  </AppProvider>
);

export default App;
