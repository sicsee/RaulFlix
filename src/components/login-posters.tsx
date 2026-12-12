"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type Poster = { id: number; title: string; posterPath: string | null };

export function LoginPosters() {
  const [posters, setPosters] = useState<Poster[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/tmdb/login-posters", { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setPosters(Array.isArray(data.posters) ? data.posters : []))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <div className="flex items-end gap-3 sm:gap-5">
      {posters.map((movie, index) => (
        <div
          key={movie.id}
          className={`relative aspect-[2/3] w-[108px] overflow-hidden rounded-lg border border-white/10 bg-[#201b15] shadow-[0_16px_42px_rgba(0,0,0,0.38)] lg:w-[120px] xl:w-[175px] 2xl:w-[230px] ${index % 2 === 0 ? "-rotate-2" : "rotate-2 translate-y-2"}`}
        >
          {movie.posterPath ? (
            <Image
              src={`https://image.tmdb.org/t/p/w500${movie.posterPath}`}
              alt={`Pôster de ${movie.title}`}
              fill
              unoptimized
              sizes="(min-width: 1536px) 230px, (min-width: 1280px) 175px, (min-width: 1024px) 120px, 108px"
              className="object-cover"
            />
          ) : null}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-3 pb-3 pt-12">
            <span className="text-sm font-medium text-white">{movie.title}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
