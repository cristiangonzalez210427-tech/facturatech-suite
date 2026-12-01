import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LgcCopilotoIA } from '../pages/LgcCopilotoIA';

export const FloatingCopilot: React.FC = () => {
  const { empresaActiva, tienePermiso } = useApp();
  const [open, setOpen] = useState(false);

  const permitido = empresaActiva === 'acap' ? tienePermiso('acap_ia') : tienePermiso('lgc_ia');
  if (!permitido) return null;

  const esAcap = empresaActiva === 'acap';

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="fixed bottom-20 right-3 sm:right-5 z-40 w-[calc(100vw-1.5rem)] sm:w-[440px] h-[72vh] max-h-[640px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <LgcCopilotoIA key={empresaActiva} modo={empresaActiva} compact onClose={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen(v => !v)}
        title="Abrir Copiloto IA (Gemini)"
        className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full text-white text-xs font-extrabold shadow-xl cursor-pointer transition ${
          esAcap
            ? 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/30'
            : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'
        }`}
      >
        {open ? <X className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
        <span className="hidden sm:inline">{open ? 'Cerrar IA' : `Copiloto IA · ${esAcap ? 'ACAP' : 'LGC'}`}</span>
      </motion.button>
    </>
  );
};
