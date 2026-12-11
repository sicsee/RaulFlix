"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, X, Sparkles } from "lucide-react";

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
            ? "border-[#d8bc7a]/25 bg-[#131710] text-[#f5f0e4]"
            : item.kind === "error"
              ? "border-[#c77d72]/30 bg-[#1d1515] text-[#f3e9e2]"
              : "border-[#d8bc7a]/25 bg-[#191710] text-[#f5f0e4]";
          const iconColor = item.kind === "error" ? "text-[#d89486]" : "text-[#dfc27f]";
          return (
            <div key={item.id} role={item.kind === "error" ? "alert" : "status"} className={`toast-enter relative flex items-center gap-3.5 overflow-hidden rounded-[18px] border px-4 py-3.5 shadow-[0_20px_60px_rgba(0,0,0,0.58)] backdrop-blur-2xl ${colors}`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#d8bc7a]/15 bg-[#d8bc7a]/[0.07]">
                {item.kind === "success" ? <Sparkles className={`h-[17px] w-[17px] ${iconColor}`} aria-hidden="true" /> : <Icon className={`h-[17px] w-[17px] ${iconColor}`} aria-hidden="true" />}
              </span>
              <p className="min-w-0 flex-1 text-[13px] font-medium leading-relaxed tracking-[0.005em]">{item.message}</p>
              <button type="button" onClick={() => dismiss(item.id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/35 transition hover:bg-white/[0.07] hover:text-white/80" aria-label="Fechar notificação">
                <X size={15} />
              </button>
              <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-px bg-gradient-to-r from-transparent via-[#d8bc7a]/35 to-transparent" />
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
