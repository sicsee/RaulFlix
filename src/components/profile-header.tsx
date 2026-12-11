"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  slug: "nicolas" | "ester";
  displayName: string;
  bio: string | null;
  avatarColor: string;
  avatarUrl: string | null;
  isOwner: boolean;
  labels: {
    editProfile: string;
    save: string;
    name: string;
    bio: string;
    avatarUrl: string;
  };
};

export function ProfileHeader({ slug, displayName, bio, avatarColor, avatarUrl, isOwner, labels }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(displayName);
  const [bioValue, setBioValue] = useState(bio ?? "");
  const [avatar, setAvatar] = useState(avatarUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const initial = useMemo(() => (name.trim()[0] || displayName.trim()[0] || "?").toUpperCase(), [name, displayName]);

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/profiles/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: name, bio: bioValue, avatarUrl: avatar || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as any).error || "SAVE_FAILED");
      setEditing(false);
      setMsg("OK");
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Erro");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-[#1A1A1E] border border-white/[0.06] rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        <div className="relative h-20 w-20 rounded-2xl overflow-hidden border border-white/10 shrink-0" style={{ backgroundColor: avatarColor + "22" }}>
          {avatarUrl ? (
            <Image src={avatarUrl} alt={displayName} fill className="object-cover" unoptimized />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-2xl font-bold" style={{ color: avatarColor }}>
              {initial}
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#71717A] uppercase tracking-wider">@{slug}</p>
              <h1 className="font-display text-3xl font-bold text-white mt-1">{displayName}</h1>
              {bio ? <p className="text-sm text-[#A1A1AA] mt-2 max-w-2xl">{bio}</p> : null}
            </div>
            {isOwner && (
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="px-3 py-2 rounded-xl border border-white/10 text-sm text-[#D4D4D8] hover:bg-white/5 transition"
              >
                {labels.editProfile}
              </button>
            )}
          </div>

          {editing && isOwner && (
            <div className="mt-5 grid gap-3 max-w-xl">
              <label className="space-y-1">
                <span className="text-xs text-[#A1A1AA]">{labels.name}</span>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-[#A1A1AA]">{labels.bio}</span>
                <textarea
                  value={bioValue}
                  onChange={(e) => setBioValue(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] outline-none focus:ring-2 focus:ring-[#F5C518]/25"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-[#A1A1AA]">{labels.avatarUrl}</span>
                <Input value={avatar} onChange={(e) => setAvatar(e.target.value)} placeholder="https://..." />
              </label>
              <div className="flex items-center gap-3">
                <Button onClick={save} disabled={saving}>
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  {labels.save}
                </Button>
                {msg && <span className="text-xs text-[#A1A1AA]">{msg}</span>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
