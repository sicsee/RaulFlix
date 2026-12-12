"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startRegistration } from "@simplewebauthn/browser";
import { Fingerprint, Trash2, Plus, Globe, ShieldCheck, Loader2, KeyRound, Smartphone, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Dictionary, Locale } from "@/lib/i18n";
import { getUiSoundsEnabled, playUiSound, setUiSoundsEnabled } from "@/lib/ui-sounds";
import { useToast } from "@/components/toast-provider";

type Passkey = {
  id: string;
  label: string | null;
  deviceType: string | null;
  backedUp: boolean;
  createdAt: string;
  lastUsedAt: string | null;
};

export function SettingsPanel({
  locale: initialLocale,
  dict,
  userAgentHint,
  accountProfile,
}: {
  locale: Locale;
  dict: Dictionary;
  userAgentHint: string;
  accountProfile: "nicolas" | "ester";
}) {
  const locale = initialLocale;
  const router = useRouter();
  const toast = useToast();
  const [passkeys, setPasskeys] = useState<Passkey[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [webauthnReady, setWebauthnReady] = useState<boolean | null>(null);
  const [label, setLabel] = useState("");
  const [soundsEnabled, setSoundsEnabled] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function loadPasskeys() {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/passkey/list", { cache: "no-store" });
      const data = await res.json();
      setPasskeys(data.items || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPasskeys();
    setSoundsEnabled(getUiSoundsEnabled());
    setWebauthnReady(
      typeof window !== "undefined" &&
        window.isSecureContext &&
        typeof window.PublicKeyCredential !== "undefined",
    );
  }, []);

  function toggleSounds() {
    const next = !soundsEnabled;
    setSoundsEnabled(next);
    setUiSoundsEnabled(next);
    if (next) playUiSound("success", true);
    toast.success(next
      ? (locale === "pt" ? "Sons da interface ativados." : "Interface sounds enabled.")
      : (locale === "pt" ? "Sons da interface desativados." : "Interface sounds disabled."));
  }

  async function registerPasskey() {
    setRegistering(true);
    if (webauthnReady === false) {
      toast.error(dict.settings.passkeyHttpsRequired);
      setRegistering(false);
      return;
    }
    try {
      const optionsRes = await fetch("/api/auth/passkey/register/options", { method: "POST" });
      const optionsData = await optionsRes.json();
      if (!optionsRes.ok) throw new Error(optionsData.error || "OPTIONS_FAILED");
      const options = optionsData.options ?? optionsData;

      const attResp = await startRegistration({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          response: attResp,
          label: label.trim() || defaultLabel(),
        }),
      });
      const verify = await verifyRes.json();
      if (!verifyRes.ok || !verify.verified) {
        throw new Error(verify.error || "VERIFY_FAILED");
      }

      setLabel("");
      toast.success(dict.settings.passkeyRegistered);
      await loadPasskeys();
    } catch (err: any) {
      console.error(err);
      const name = err?.name || "";
      const detail = String(err?.message || "");
      if (detail.includes("PASSKEY_REQUIRES_DOMAIN")) {
        toast.error(dict.settings.passkeyDomainRequired);
      } else if (detail.includes("PASSKEY_REQUIRES_HTTPS") || detail.includes("PASSKEY_ORIGIN_INVALID")) {
        toast.error(dict.settings.passkeyHttpsRequired);
      } else if (name === "NotAllowedError" || detail.includes("NotAllowedError")) {
        toast.error(dict.settings.passkeyCancelled);
      } else if (name === "InvalidStateError" || detail.includes("InvalidStateError")) {
        toast.error(dict.settings.passkeyAlreadyExists);
      } else {
        toast.error(dict.settings.passkeyRegisterError);
      }
    } finally {
      setRegistering(false);
    }
  }

  async function deletePasskey(id: string) {
    if (!confirm(dict.settings.passkeyDeleteConfirm)) return;
    try {
      const res = await fetch("/api/auth/passkey/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("PASSKEY_DELETE_FAILED");
      setPasskeys((prev) => prev.filter((p) => p.id !== id));
      toast.success(dict.settings.passkeyDeleted);
    } catch {
      toast.error(dict.settings.passkeyDeleteError);
    }
  }

  function defaultLabel() {
    const ua = userAgentHint.toLowerCase();
    if (ua.includes("iphone")) return "iPhone";
    if (ua.includes("ipad")) return "iPad";
    if (ua.includes("mac os") || ua.includes("macintosh")) return "Mac";
    if (ua.includes("android")) return "Android";
    if (ua.includes("windows")) return "Windows";
    return "Passkey";
  }

  function switchLocale(next: Locale) {
    startTransition(async () => {
      try {
        const response = await fetch("/api/locale", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: next }),
        });
        if (!response.ok) throw new Error("LOCALE_SAVE_FAILED");
        toast.success(next === "pt" ? "Idioma atualizado." : "Language updated.");
        router.refresh();
      } catch {
        toast.error(next === "pt" ? "Não foi possível alterar o idioma." : "Could not change the language.");
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Language */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="h-4 w-4 text-[var(--accent)]" />
            {dict.settings.language}
          </CardTitle>
          <p className="text-sm text-[var(--muted)]">{dict.settings.languageHint}</p>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => switchLocale("pt")}
              disabled={isPending}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                locale === "pt"
                  ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)]"
                  : "border-[var(--border)] bg-white/[0.02] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              <span className="text-base">🇧🇷</span> Português
            </button>
            <button
              type="button"
              onClick={() => switchLocale("en")}
              disabled={isPending}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                locale === "en"
                  ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)]"
                  : "border-[var(--border)] bg-white/[0.02] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              <span className="text-base">🇺🇸</span> English
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Interface sounds */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            {soundsEnabled ? <Volume2 className="h-4 w-4 text-[var(--accent)]" /> : <VolumeX className="h-4 w-4 text-[var(--accent)]" />}
            {locale === "pt" ? "Sons da interface" : "Interface sounds"}
          </CardTitle>
          <p className="text-sm text-[var(--muted)]">
            {locale === "pt" ? "Ative sons suaves para ações como favoritar e salvar." : "Enable subtle sounds for actions like favoriting and saving."}
          </p>
        </CardHeader>
        <CardContent>
          <button
            type="button"
            role="switch"
            aria-checked={soundsEnabled}
            onClick={toggleSounds}
            className={`inline-flex min-h-12 w-full items-center justify-between gap-4 rounded-xl border px-4 py-2.5 text-left text-sm transition sm:w-auto sm:min-w-64 ${soundsEnabled ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--fg)]" : "border-[var(--border)] bg-white/[0.02] text-[var(--muted)]"}`}
          >
            <span className="min-w-0 flex-1">{locale === "pt" ? "Reproduzir sons" : "Play interface sounds"}</span>
            <span className="inline-flex items-center gap-3">
              <span className="text-xs font-semibold">{soundsEnabled ? (locale === "pt" ? "Ativos" : "On") : (locale === "pt" ? "Desativados" : "Off")}</span>
              <span className={`relative h-6 w-11 rounded-full transition-colors ${soundsEnabled ? "bg-[var(--accent)]" : "bg-white/15"}`} aria-hidden="true">
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${soundsEnabled ? "translate-x-[22px]" : "translate-x-0.5"}`} />
              </span>
            </span>
          </button>
        </CardContent>
      </Card>

      {/* Each account manages its own passkeys. */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Fingerprint className="h-4 w-4 text-[var(--accent)]" />
                {dict.settings.passkeys} · {accountProfile === "ester" ? "Ester" : "Nicolas"}
              </CardTitle>
              <p className="mt-1 text-sm text-[var(--muted)]">{dict.settings.passkeysHint}</p>
            </div>
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              {dict.settings.passkeyRecommended}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-2xl border border-[var(--border)] bg-[#151210] p-4">
            <p className="mb-3 text-sm font-medium text-[var(--fg)]">{dict.settings.registerPasskey}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <Input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={dict.settings.passkeyLabelPlaceholder}
                  maxLength={60}
                />
                <p className="mt-1.5 text-[11px] text-[var(--muted)]">{dict.settings.passkeyLabelHint}</p>
              </div>
              <Button type="button" onClick={registerPasskey} disabled={registering || webauthnReady === false} className="sm:self-start">
                {registering ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {registering ? dict.settings.registering : dict.settings.registerPasskeyButton}
              </Button>
            </div>
            {webauthnReady === false ? (
              <p className="mt-3 text-xs text-amber-300/90">{dict.settings.passkeyHttpsRequired}</p>
            ) : (
              <p className="mt-3 text-xs text-[var(--muted)]">{dict.settings.passkeyDeviceNote}</p>
            )}
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
              {dict.settings.registeredPasskeys}
            </p>
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-sm text-[var(--muted)]">
                <Loader2 className="h-4 w-4 animate-spin" /> {dict.common.loading}
              </div>
            ) : passkeys.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-8 text-center">
                <KeyRound className="mx-auto h-7 w-7 text-[var(--muted)]" />
                <p className="mt-3 text-sm text-[var(--muted)]">{dict.settings.noPasskeys}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">{dict.settings.noPasskeysHint}</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {passkeys.map((pk) => (
                  <li
                    key={pk.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
                        <Smartphone className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--fg)]">
                          {pk.label || dict.settings.unnamedPasskey}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                          {dict.settings.addedOn}{" "}
                          {new Date(pk.createdAt).toLocaleDateString(locale === "pt" ? "pt-BR" : "en-US")}
                          {pk.backedUp ? <span className="ml-2 text-emerald-300/80">• {dict.settings.synced}</span> : null}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deletePasskey(pk.id)}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-transparent text-[var(--muted)] transition hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-300"
                      title={dict.common.delete}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>

      {/* About / security note */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
            {dict.settings.security}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[var(--muted)]">
          <p>{dict.settings.securityNote}</p>
          <ul className="list-inside list-disc space-y-1 text-xs">
            <li>{dict.settings.securityBullet1}</li>
            <li>{dict.settings.securityBullet2}</li>
            <li>{dict.settings.securityBullet3}</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
