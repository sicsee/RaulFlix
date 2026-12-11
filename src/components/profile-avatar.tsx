"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export function ProfileAvatar({
  slug,
  name,
  color,
  imageUrl,
  className = "",
}: {
  slug: string;
  name: string;
  color?: string | null;
  imageUrl?: string | null;
  className?: string;
}) {
  const uploadedImage = `/api/profiles/${slug}/image?asset=avatar`;
  const [source, setSource] = useState(imageUrl || uploadedImage);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setSource(imageUrl || uploadedImage);
    setFailed(false);
  }, [imageUrl, uploadedImage]);

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full text-[10px] font-bold text-white ring-1 ring-white/20 ${className}`} style={{ backgroundColor: color || "#766b5e" }} title={name}>
      {!failed ? (
        <Image
          src={source}
          alt={name}
          fill
          unoptimized
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => {
            if (source !== uploadedImage) setSource(uploadedImage);
            else setFailed(true);
          }}
        />
      ) : name.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}
