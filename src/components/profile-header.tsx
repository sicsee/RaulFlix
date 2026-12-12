"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ImagePlus, Loader2, Pencil, Save, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProfileImageCropper } from "@/components/profile-image-cropper";
import { useToast } from "@/components/toast-provider";

type Props = {
  slug: "nicolas" | "ester";
  displayName: string;
  bio: string | null;
  avatarColor: string;
  avatarUrl: string | null;
  avatarPreviewUrl: string | null;
  canEdit: boolean;
  locale: "pt" | "en";
};

export function ProfileHeader({ slug, displayName, bio, avatarColor, avatarUrl, avatarPreviewUrl, canEdit, locale }: Props) {
  const router = useRouter();
  const toast = useToast();
  const isPt = locale === "pt";
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(displayName);
  const [bioValue, setBioValue] = useState(bio ?? "");
  const [avatar, setAvatar] = useState(avatarUrl ?? "");
  const [avatarData, setAvatarData] = useState<string | null>(null);
  const [avatarDirty, setAvatarDirty] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [photoAccent, setPhotoAccent] = useState(avatarColor);
  const [saving, setSaving] = useState(false);

  const initial = useMemo(() => (name.trim()[0] || displayName.trim()[0] || "?").toUpperCase(), [name, displayName]);
  const shownAvatar = avatarData ?? (avatarDirty ? avatar || null : avatarPreviewUrl);

  useEffect(() => {
    setPhotoAccent(avatarColor);
    if (!shownAvatar) return;
    let cancelled = false;
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 24;
        canvas.height = 24;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0, 24, 24);
        const pixels = context.getImageData(0, 0, 24, 24).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i + 3] < 128) continue;
          const max = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
          const min = Math.min(pixels[i], pixels[i + 1], pixels[i + 2]);
          if (max - min < 18 || max < 28 || min > 245) continue;
          r += pixels[i];
          g += pixels[i + 1];
          b += pixels[i + 2];
          count++;
        }
        if (!cancelled && count) {
          const hex = (value: number) => Math.round(value / count).toString(16).padStart(2, "0");
          setPhotoAccent(`#${hex(r)}${hex(g)}${hex(b)}`);
        }
      } catch {
        // Cross-origin hosts may block canvas sampling; use the profile theme color.
      }
    };
    image.src = shownAvatar;
    return () => { cancelled = true; image.onload = null; };
  }, [shownAvatar, avatarColor]);

  const safePhotoAccent = /^#[\da-f]{6}$/i.test(photoAccent) ? photoAccent : avatarColor;

  function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(isPt ? "Escolha um arquivo de imagem." : "Choose an image file.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast.error(isPt ? "A imagem deve ter até 15 MB." : "The image must be 15 MB or smaller.");
      return;
    }
    setCropFile(file);
  }

  function applyAvatar(dataUrl: string) {
    setAvatarData(dataUrl);
    setAvatar("");
    setAvatarDirty(true);
    setCropFile(null);
  }

  async function save() {
    setSaving(true);
    try {
      const body = {
        displayName: name,
        bio: bioValue,
        ...(avatarDirty ? { avatarUrl: avatarData ? null : avatar.trim() || null, avatarData } : {}),
      };
      const res = await fetch(`/api/profiles/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error || "SAVE_FAILED");
      setName(name.trim() || slug);
      setBioValue(bioValue.trim());
      setAvatar(avatar.trim());
      setAvatarDirty(false);
      setEditing(false);
      toast.success(isPt ? "Perfil atualizado." : "Profile updated.");
      router.refresh();
    } catch {
      toast.error(isPt ? "Não foi possível salvar o perfil." : "Could not save the profile.");
    } finally {
      setSaving(false);
    }
  }

  function toggleEditor() {
    if (editing) {
      setName(displayName);
      setBioValue(bio ?? "");
      setAvatar(avatarUrl ?? "");
      setAvatarData(null);
      setAvatarDirty(false);
      setCropFile(null);
    }
    setEditing((value) => !value);
  }

  function removeAvatar() {
    setAvatar("");
    setAvatarData(null);
    setAvatarDirty(true);
  }

  return (
    <>
      <section className="panel relative isolate overflow-hidden rounded-3xl">
        <div className="h-32 sm:h-48" style={{ backgroundColor: `color-mix(in srgb, ${safePhotoAccent} 27%, #151518)` }} />
        <div className="relative -mt-12 flex flex-col gap-4 px-5 pb-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-7">
          <div className="flex min-w-0 items-end gap-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-4 border-[#151518] bg-[#202024] shadow-xl sm:h-24 sm:w-24" style={{ backgroundColor: `${safePhotoAccent}22` }}>
              {shownAvatar ? <Image src={shownAvatar} alt={name || displayName} fill unoptimized className="object-cover" sizes="96px" /> : <div className="grid h-full place-items-center text-3xl font-bold" style={{ color: safePhotoAccent }}>{initial}</div>}
            </div>
            <div className="min-w-0 pb-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">@{slug}</p>
              <h1 className="mt-1 truncate font-display text-2xl font-bold text-white sm:text-3xl">{displayName}</h1>
            </div>
          </div>
          {canEdit ? <Button type="button" onClick={toggleEditor} className="w-full shrink-0 sm:w-auto">
            {editing ? <X size={15} /> : <Pencil size={15} />}
            {editing ? (isPt ? "Fechar edição" : "Close editor") : (isPt ? "Editar perfil" : "Edit profile")}
          </Button> : null}
        </div>
        {bio ? <p className="px-5 pb-5 text-sm leading-relaxed text-white/60 sm:px-8">{bio}</p> : null}

        {editing && (
          <div className="border-t border-white/[0.08] bg-black/15 p-5 sm:p-8">
            <div className="grid gap-4">
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-white/60">{isPt ? "Nome de exibição" : "Display name"}</span>
                <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-white/60">Bio</span>
                <textarea value={bioValue} onChange={(event) => setBioValue(event.target.value)} rows={3} maxLength={240} className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[var(--accent)]/40 focus:ring-2 focus:ring-[var(--accent)]/10" />
              </label>
              <ImageField
                locale={locale}
                value={avatar}
                hasImage={Boolean(shownAvatar)}
                inputRef={avatarInputRef}
                onChange={(event) => { setAvatar(event.target.value); setAvatarData(null); setAvatarDirty(true); }}
                onChoose={() => avatarInputRef.current?.click()}
                onFile={chooseAvatar}
                onRemove={removeAvatar}
              />
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button type="button" onClick={save} disabled={saving}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {isPt ? "Salvar perfil" : "Save profile"}
              </Button>
            </div>
          </div>
        )}
      </section>

      {cropFile ? <ProfileImageCropper file={cropFile} locale={locale} onCancel={() => setCropFile(null)} onApply={applyAvatar} /> : null}
    </>
  );
}

function ImageField({
  locale, value, hasImage, inputRef, onChange, onChoose, onFile, onRemove,
}: {
  locale: "pt" | "en";
  value: string;
  hasImage: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onChoose: () => void;
  onFile: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  const isPt = locale === "pt";
  const title = isPt ? "Foto do perfil" : "Profile photo";
  return (
    <div className="min-w-0 space-y-2">
      <label className="space-y-1.5">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-white/60"><ImagePlus size={14} />{title} · URL</span>
        <Input value={value} onChange={onChange} placeholder="https://..." maxLength={500} />
      </label>
      <p className="text-[11px] text-white/35">{isPt ? "Cole um link ou selecione uma imagem do dispositivo." : "Paste a link or choose an image from device."}</p>
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" onChange={onFile} aria-label={isPt ? "Escolher foto do perfil do dispositivo" : "Choose profile photo from device"} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onChoose} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-xs font-medium text-white/75 transition hover:bg-white/[0.07]">
          <Upload size={14} />{isPt ? "Escolher do dispositivo" : "Choose from device"}
        </button>
        {hasImage ? (
          <button type="button" onClick={onRemove} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/10 px-3 text-xs text-white/45 transition hover:border-red-300/20 hover:text-red-200">
            <Trash2 size={13} />{isPt ? "Remover" : "Remove"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
