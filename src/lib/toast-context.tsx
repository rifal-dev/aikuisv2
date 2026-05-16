'use client';

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => removeToast(id), 5000); // Auto remove after 5s
  }, [removeToast]);

  const success = useCallback((msg: string) => toast(msg, 'success'), [toast]);
  const error = useCallback((msg: string) => toast(msg, 'error'), [toast]);
  const info = useCallback((msg: string) => toast(msg, 'info'), [toast]);

  return (
    <ToastContext.Provider value={{ toast, success, error, info }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, x: 20 }}
              className={`neo-shadow-sm neo-border flex items-center gap-3 p-4 rounded-lg bg-white min-w-[300px] max-w-md ${
                t.type === 'error' ? 'border-red-500' : t.type === 'success' ? 'border-green-500' : 'border-black'
              }`}
            >
              <div className={`p-2 rounded-full border-2 border-black ${
                t.type === 'error' ? 'bg-red-400' : t.type === 'success' ? 'bg-neo-green' : 'bg-neo-blue'
              }`}>
                {t.type === 'error' && <AlertCircle size={20} className="text-white" />}
                {t.type === 'success' && <CheckCircle2 size={20} className="text-black" />}
                {t.type === 'info' && <Info size={20} className="text-black" />}
              </div>
              <div className="flex-1 font-bold">{t.message}</div>
              <button onClick={() => removeToast(t.id)} className="hover:bg-gray-200 p-1 rounded-md transition-colors">
                <X size={20} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
