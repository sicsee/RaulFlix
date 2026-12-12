"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import { ArrowRight, KeyRound, Loader2, Lock } from "lucide-react";
import { useToast } from "@/components/toast-provider";

type Dictionary = {
  password: string;
  passwordPlaceholder: string;
  login: string;
  or: string;
  loginWithPasskey: string;
  passkeyHint: string;
  invalidPassword: string;
  genericError: string;
  httpsRequired: string;
  domainRequired?: string;
};

function passkeyErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "name" in err) {
    const name = String((err as { name?: string }).name);
    if (name === "NotAllowedError") return "Operação cancelada ou não permitida.";
    if (name === "InvalidStateError") return "Este passkey não está mais válido para este dispositivo.";
    if (name === "NotSupportedError") return "Passkeys não são suportados neste navegador.";
    if (name === "SecurityError") return "Passkeys exigem uma conexão segura (HTTPS) ou localhost.";
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function safeRedirect(target: string): string {
  if (!target) return "/";
  // Only allow same-origin relative paths
  if (target.startsWith("/") && !target.startsWith("//")) return target;
  return "/";
}

export function LoginForm({
  redirectTo,
  dict,
}: {
  redirectTo: string;
  dict: Dictionary;
}) {
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [profile, setProfile] = useState<"nicolas" | "ester">("nicolas");
  const [loading, setLoading] = useState(false);
  const [pkLoading, setPkLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passkeyReady, setPasskeyReady] = useState<boolean | null>(null);
  const [passkeysConfigured, setPasskeysConfigured] = useState(false);

  // WebAuthn is only available in a secure context with PublicKeyCredential.
  useEffect(() => {
    setPasskeyReady(
      typeof window !== "undefined" &&
        window.isSecureContext &&
        typeof window.PublicKeyCredential !== "undefined",
    );
    let cancelled = false;
    setPasskeysConfigured(false);
    fetch(`/api/auth/session?profile=${profile}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => { if (!cancelled) setPasskeysConfigured(Boolean(data.passkeysConfigured)); })
      .catch(() => { if (!cancelled) setPasskeysConfigured(false); });
    return () => { cancelled = true; };
  }, [profile]);

  async function onPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, profile }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const message = data.error === "INVALID_PASSWORD"
          ? dict.invalidPassword
          : data.error === "ESTER_PASSWORD_NOT_CONFIGURED"
            ? "Configure ESTER_PASSWORD no .env para ativar o login da Ester."
            : dict.genericError;
        setError(message);
        toast.error(message);
        return;
      }
      // Hard navigation is more reliable on mobile browsers / LAN IP origins
      // (avoids cases where client-side router refresh doesn't pick up the new cookie).
      const target = safeRedirect(redirectTo || "/dashboard");
      window.location.assign(target);
      return;
    } catch {
      setError(dict.genericError);
      toast.error(dict.genericError);
    } finally {
      setLoading(false);
    }
  }

  async function onPasskeyLogin() {
    if (pkLoading) return;
    setPkLoading(true);
    setError(null);
    try {
      const optionsRes = await fetch("/api/auth/passkey/login/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      const optionsJson = await optionsRes.json().catch(() => ({}));
      if (!optionsRes.ok) {
        throw new Error(optionsJson.error || dict.genericError);
      }
      const options = optionsJson.options ?? optionsJson;
      const asseResp = await startAuthentication({ optionsJSON: options });
      const verifyRes = await fetch("/api/auth/passkey/login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: asseResp }),
      });
      const verifyJson = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) {
        throw new Error(verifyJson.error || dict.genericError);
      }
      const target = safeRedirect(redirectTo || "/dashboard");
      window.location.assign(target);
      return;
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err ?? "");
      let message: string;
      if (detail.includes("PASSKEY_REQUIRES_DOMAIN")) {
        message = dict.domainRequired ?? dict.httpsRequired;
      } else if (detail.includes("PASSKEY_REQUIRES_HTTPS") || detail.includes("PASSKEY_ORIGIN_INVALID")) {
        message = dict.httpsRequired;
      } else {
        message = passkeyErrorMessage(err, dict.genericError);
      }
      setError(message);
      toast.error(message);
    } finally {
      setPkLoading(false);
    }
  }

  const passkeyBlocked = passkeyReady !== true || !passkeysConfigured;

  return (
    <div className="w-full max-w-sm space-y-7">
      <div className="flex items-center gap-4 lg:hidden">
        <Image
          src="/logo.png"
          alt="RaulFlix"
          width={88}
          height={88}
          className="h-[88px] w-[88px] object-contain"
          priority
        />
        <div className="min-w-0">
          <p className="font-display text-[25px] leading-none tracking-tight text-[#f3f1ec]">
            Raul<span className="text-[#e2b45a]">Flix</span>
          </p>
          <p className="mt-1 text-[10px] font-semibold tracking-[0.2em] uppercase text-[#8a857d]">
            Cinema log
          </p>
        </div>
      </div>

      <div className="mb-7">
        <p className="font-display text-2xl font-semibold tracking-tight text-[#f3f1ec]">
          Que bom ter você por aqui.
        </p>
        <p className="mt-2 text-sm text-[#8a857d]">Entre para continuar o diário de vocês.</p>
      </div>

      <form onSubmit={onPasswordSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] p-1">
          {(["nicolas", "ester"] as const).map((account) => (
            <button key={account} type="button" onClick={() => { setProfile(account); setError(null); }} aria-pressed={profile === account}
              className={`h-10 rounded-lg text-sm font-medium transition ${profile === account ? "bg-[#d4a35a] text-[#141210]" : "text-white/55 hover:text-white"}`}>
              {account === "nicolas" ? "Nicolas · Admin" : "Ester"}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <label htmlFor="password" className="text-[13px] font-medium text-[#cfcac2]">
            {dict.password}
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#7a756e]">
              <Lock size={16} />
            </div>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={dict.passwordPlaceholder}
              className="w-full h-12 rounded-xl bg-[#1a1816] border border-white/[0.08] pl-11 pr-4 text-[14px] text-[#f5f1ea] placeholder:text-[#6a665f] outline-none transition-all focus:border-[#d4a35a]/50 focus:ring-2 focus:ring-[#d4a35a]/15"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.08] px-4 py-3 text-[13px] text-rose-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !password}
          className="group w-full h-12 rounded-xl bg-[#d4a35a] text-[#141210] font-semibold text-[14px] inline-flex items-center justify-center gap-2 hover:bg-[#e0b46e] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : null}
          <span>{loading ? "..." : dict.login}</span>
          {!loading && <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />}
        </button>
      </form>

      <>
        <div className="flex items-center gap-4">
          <div className="h-px flex-1 bg-white/[0.08]" />
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#7a756e]">{dict.or}</span>
          <div className="h-px flex-1 bg-white/[0.08]" />
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={onPasskeyLogin}
            disabled={pkLoading || passkeyBlocked}
            className="w-full h-12 rounded-xl bg-transparent border border-white/[0.12] text-[#e8e3da] font-medium text-[14px] inline-flex items-center justify-center gap-2.5 hover:bg-white/[0.04] hover:border-white/[0.2] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pkLoading ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} className="text-[#d4a35a]" />}
          <span>{dict.loginWithPasskey}{profile === "ester" ? " · Ester" : " · Nicolas"}</span>
          </button>
          <p className="text-center text-[12px] leading-relaxed text-[#7f7a73]">
          {passkeyReady !== true ? dict.httpsRequired : passkeysConfigured ? dict.passkeyHint : "Cadastre um passkey nas configurações desta conta após entrar com senha."}
          </p>
        </div>
      </>
    </div>
  );
}
