"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, ImagePlus, Loader2, Pencil, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  slug: "nicolas" | "ester";
  displayName: string;
  bio: string | null;
  avatarColor: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  locale: "pt" | "en";
};

export function ProfileHeader({ slug, displayName, bio, avatarColor, avatarUrl, bannerUrl, locale }: Props) {
  const router = useRouter();
  const isPt = locale === "pt";
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(displayName);
  const [bioValue, setBioValue] = useState(bio ?? "");
  const [avatar, setAvatar] = useState(avatarUrl ?? "");
  const [banner, setBanner] = useState(bannerUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const initial = useMemo(() => (name.trim()[0] || displayName.trim()[0] || "?").toUpperCase(), [name, displayName]);

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/profiles/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: name, bio: bioValue, avatarUrl: avatar || null, bannerUrl: banner || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error || "SAVE_FAILED");
      setName(name.trim() || slug);
      setBioValue(bioValue.trim());
      setAvatar(avatar.trim());
      setBanner(banner.trim());
      setEditing(false);
      setMessage(isPt ? "Perfil atualizado." : "Profile updated.");
      router.refresh();
    } catch {
      setMessage(isPt ? "Não foi possível salvar o perfil." : "Could not save the profile.");
    } finally {
      setSaving(false);
    }
  }

  function toggleEditor() {
    if (editing) {
      setName(displayName);
      setBioValue(bio ?? "");
      setAvatar(avatarUrl ?? "");
      setBanner(bannerUrl ?? "");
    }
    setEditing((value) => !value);
    setMessage(null);
  }

  return (
    <section className="panel relative isolate overflow-hidden rounded-3xl">
      <div className="relative h-32 overflow-hidden bg-[radial-gradient(ellipse_at_top_right,rgba(230,177,92,0.3),transparent_60%),linear-gradient(135deg,#1b1a19,#101114)] sm:h-48">
        {banner ? <Image src={banner} alt="" fill unoptimized className="object-cover" sizes="100vw" /> : null}
        <div className="absolute inset-0 bg-gradient-to-t from-[#101114] via-black/10 to-black/10" />
      </div>
      <div className="relative -mt-12 flex flex-col gap-4 px-5 pb-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-7">
        <div className="flex min-w-0 items-end gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-4 border-[#151518] bg-[#202024] shadow-xl sm:h-24 sm:w-24" style={{ backgroundColor: `${avatarColor}22` }}>
            {avatar ? <Image src={avatar} alt={name || displayName} fill unoptimized className="object-cover" sizes="96px" /> : <div className="grid h-full place-items-center text-3xl font-bold" style={{ color: avatarColor }}>{initial}</div>}
          </div>
          <div className="min-w-0 pb-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">@{slug}</p>
            <h1 className="mt-1 truncate font-display text-2xl font-bold text-white sm:text-3xl">{displayName}</h1>
          </div>
        </div>
        <Button type="button" onClick={toggleEditor} className="w-full shrink-0 sm:w-auto">
          {editing ? <X size={15} /> : <Pencil size={15} />}
          {editing ? (isPt ? "Fechar edição" : "Close editor") : (isPt ? "Editar perfil" : "Edit profile")}
        </Button>
      </div>
      {bio ? <p className="px-5 pb-5 text-sm leading-relaxed text-white/60 sm:px-8">{bio}</p> : null}

      {editing && (
        <div className="border-t border-white/[0.08] bg-black/15 p-5 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-white/60">{isPt ? "Nome de exibição" : "Display name"}</span>
              <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} />
            </label>
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-white/60">{isPt ? "Bio" : "Bio"}</span>
              <textarea value={bioValue} onChange={(event) => setBioValue(event.target.value)} rows={3} maxLength={240} className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[var(--accent)]/40 focus:ring-2 focus:ring-[var(--accent)]/10" />
            </label>
            <label className="space-y-1.5">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-white/60"><ImagePlus size={14} />{isPt ? "Foto do perfil (URL)" : "Profile photo (URL)"}</span>
              <Input value={avatar} onChange={(event) => setAvatar(event.target.value)} placeholder="https://..." maxLength={500} />
              <span className="block text-[11px] text-white/35">{isPt ? "Use um link público ou caminho local, como /foto.jpg." : "Use a public URL or a local path, such as /photo.jpg."}</span>
            </label>
            <label className="space-y-1.5">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-white/60"><ImagePlus size={14} />{isPt ? "Banner do perfil (URL)" : "Profile banner (URL)"}</span>
              <Input value={banner} onChange={(event) => setBanner(event.target.value)} placeholder="https://..." maxLength={500} />
              <span className="block text-[11px] text-white/35">{isPt ? "Use um link público ou caminho local, como /banner.jpg." : "Use the public URL or a local path, such as /banner.jpg."}</span>
            </label>
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button type="button" onClick={save} disabled={saving}>
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              {isPt ? "Salvar perfil" : "Save profile"}
            </Button>
            {message ? <span role="status" className="inline-flex items-center gap-1.5 text-sm text-white/60"><Check size={14} />{message}</span> : null}
          </div>
        </div>
      )}
    </section>
  );
}
