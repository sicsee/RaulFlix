"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; message: string; kind: ToastKind };
type ToastApi = {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer != null) window.clearTimeout(timer);
    timers.current.delete(id);
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const show = useCallback((message: string, kind: ToastKind) => {
    const trimmed = message.trim();
    if (!trimmed) return;
    const id = ++nextId.current;
    setItems((current) => [...current.slice(-3), { id, message: trimmed, kind }]);
    timers.current.set(id, window.setTimeout(() => dismiss(id), 4800));
  }, [dismiss]);

  const success = useCallback((message: string) => show(message, "success"), [show]);
  const error = useCallback((message: string) => show(message, "error"), [show]);
  const info = useCallback((message: string) => show(message, "info"), [show]);
  const api = useMemo<ToastApi>(() => ({ success, error, info }), [success, error, info]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
  }, []);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-viewport" aria-label="Notificações" aria-live="polite" aria-relevant="additions text">
        {items.map((item) => {
          const Icon = item.kind === "success" ? CheckCircle2 : item.kind === "error" ? AlertCircle : Info;
          const colors = item.kind === "success"
            ? "border-emerald-300/20 bg-[#102019] text-emerald-100"
            : item.kind === "error"
              ? "border-rose-300/20 bg-[#241517] text-rose-100"
              : "border-[var(--accent)]/25 bg-[#1d1a14] text-[#f5e6c8]";
          const iconColor = item.kind === "success" ? "text-emerald-300" : item.kind === "error" ? "text-rose-300" : "text-[var(--accent)]";
          return (
            <div key={item.id} role={item.kind === "error" ? "alert" : "status"} className={`toast-enter flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.38)] backdrop-blur-xl ${colors}`}>
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
              <p className="min-w-0 flex-1 text-sm font-medium leading-relaxed">{item.message}</p>
              <button type="button" onClick={() => dismiss(item.id)} className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/45 transition hover:bg-white/[0.08] hover:text-white" aria-label="Fechar notificação">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used inside ToastProvider");
  return value;
}
