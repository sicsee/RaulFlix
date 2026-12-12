"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Move, X, ZoomIn } from "lucide-react";

type CropKind = "avatar" | "banner";

type Props = {
  file: File;
  kind: CropKind;
  locale: "pt" | "en";
  onCancel: () => void;
  onApply: (dataUrl: string) => void;
};

const clamp = (value: number) => Math.max(-100, Math.min(100, value));

export function ProfileImageCropper({ file, kind, locale, onCancel, onApply }: Props) {
  const isPt = locale === "pt";
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [source, setSource] = useState("");
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSource(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const update = () => setViewport({ width: element.clientWidth, height: element.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [kind]);

  const baseScale = imageSize.width && viewport.width
    ? kind === "banner"
      ? Math.min(viewport.width / imageSize.width, viewport.height / imageSize.height)
      : Math.max(viewport.width / imageSize.width, viewport.height / imageSize.height)
    : 0;
  const scale = baseScale * zoom;
  const imageWidth = imageSize.width * scale;
  const imageHeight = imageSize.height * scale;
  const overflowX = Math.max(0, imageWidth - viewport.width);
  const overflowY = Math.max(0, imageHeight - viewport.height);
  const left = overflowX > 0 ? -overflowX * (position.x + 100) / 200 : (viewport.width - imageWidth) / 2;
  const top = overflowY > 0 ? -overflowY * (position.y + 100) / 200 : (viewport.height - imageHeight) / 2;

  function moveImage(event: React.PointerEvent<HTMLDivElement>) {
    const previous = dragRef.current;
    if (!previous) return;
    const deltaX = event.clientX - previous.x;
    const deltaY = event.clientY - previous.y;
    dragRef.current = { x: event.clientX, y: event.clientY };
    if (overflowX > 0) setPosition((value) => ({ ...value, x: clamp(value.x - deltaX * 200 / overflowX) }));
    if (overflowY > 0) setPosition((value) => ({ ...value, y: clamp(value.y - deltaY * 200 / overflowY) }));
  }

  async function applyCrop() {
    const image = viewportRef.current?.querySelector("img");
    if (!image || !image.naturalWidth || !scale) {
      setError(isPt ? "Não foi possível abrir esta imagem. Escolha outro arquivo." : "Could not open this image. Choose another file.");
      return;
    }
    setApplying(true);
    setError(null);
    try {
      const outputWidth = kind === "avatar" ? 512 : 1440;
      const outputHeight = kind === "avatar" ? 512 : 480;
      const canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("CANVAS_UNAVAILABLE");
      if (kind === "banner") {
        context.fillStyle = "#111318";
        context.fillRect(0, 0, outputWidth, outputHeight);
        const fit = Math.min(outputWidth / image.naturalWidth, outputHeight / image.naturalHeight);
        const fittedWidth = image.naturalWidth * fit;
        const fittedHeight = image.naturalHeight * fit;
        context.drawImage(image, (outputWidth - fittedWidth) / 2, (outputHeight - fittedHeight) / 2, fittedWidth, fittedHeight);
      } else {
        const sourceX = overflowX * (position.x + 100) / 200 / scale;
        const sourceY = overflowY * (position.y + 100) / 200 / scale;
        const sourceWidth = viewport.width / scale;
        const sourceHeight = viewport.height / scale;
        context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, outputWidth, outputHeight);
      }
      let dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      if (dataUrl.length > 2_000_000) dataUrl = canvas.toDataURL("image/jpeg", 0.65);
      if (dataUrl.length > 2_000_000) throw new Error("IMAGE_TOO_LARGE");
      onApply(dataUrl);
    } catch {
      setError(isPt ? "Não foi possível preparar a imagem. Tente um arquivo menor." : "Could not prepare this image. Try a smaller file.");
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="presentation">
      <section className={`max-h-[96dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#151518] p-5 shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl sm:p-6 ${kind === "banner" ? "sm:max-w-4xl" : "sm:max-w-2xl"}`} role="dialog" aria-modal="true" aria-labelledby="profile-image-crop-title">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="profile-image-crop-title" className="font-display text-xl font-semibold text-white">
              {isPt ? (kind === "avatar" ? "Ajustar foto do perfil" : "Ajustar banner") : (kind === "avatar" ? "Adjust profile photo" : "Adjust banner")}
            </h2>
            <p className="mt-1 max-w-md truncate text-xs text-white/45">{file.name}</p>
          </div>
          <button type="button" onClick={onCancel} aria-label={isPt ? "Fechar" : "Close"} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white/55 transition hover:bg-white/10 hover:text-white">
            <X size={18} />
          </button>
        </header>

        <div className="flex flex-col items-center">
          <div
            ref={viewportRef}
            className={`relative isolate mx-auto overflow-hidden rounded-2xl bg-black/50 ring-1 ring-white/15 ${kind === "avatar" ? "aspect-square w-[min(76vw,360px)] cursor-grab active:cursor-grabbing" : "aspect-[3/1] w-full"} touch-none`}
            onPointerDown={(event) => { dragRef.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
            onPointerMove={moveImage}
            onPointerUp={() => { dragRef.current = null; }}
            onPointerCancel={() => { dragRef.current = null; }}
          >
            {source ? (
              <img
                src={source}
                alt=""
                draggable={false}
                onLoad={(event) => setImageSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
                onError={() => setError(isPt ? "Formato de imagem não compatível." : "Unsupported image format.")}
                className="pointer-events-none absolute max-w-none select-none"
                style={{ width: imageWidth || "100%", height: imageHeight || "100%", left, top }}
              />
            ) : <div className="absolute inset-0 animate-pulse bg-white/5" />}
            <span className="pointer-events-none absolute inset-2 rounded-xl border border-white/55" />
            {kind === "avatar" ? <>
              <span className="pointer-events-none absolute inset-1/3 border-x border-white/20" />
              <span className="pointer-events-none absolute inset-1/3 border-y border-white/20" />
            </> : null}
          </div>
          <p className="mt-3 inline-flex items-center gap-2 text-xs text-white/45">{kind === "avatar" ? <><Move size={13} />{isPt ? "Arraste a imagem para ajustar o enquadramento." : "Drag the image to adjust the crop."}</> : (isPt ? "O banner manterá a imagem inteira." : "The full image will be kept in the banner.")}</p>
        </div>

        {kind === "avatar" ? <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="space-y-2 sm:col-span-3">
            <span className="inline-flex items-center gap-2 text-xs text-white/65"><ZoomIn size={14} />{isPt ? "Zoom" : "Zoom"}</span>
            <input type="range" min="1" max="3" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="w-full accent-[var(--accent)]" aria-label={isPt ? "Zoom da imagem" : "Image zoom"} />
          </label>
          <label className="space-y-2">
            <span className="block text-xs text-white/65">{isPt ? "Mover na horizontal" : "Move horizontally"}</span>
            <input type="range" min="-100" max="100" value={position.x} onChange={(event) => setPosition((value) => ({ ...value, x: Number(event.target.value) }))} className="w-full accent-[var(--accent)]" aria-label={isPt ? "Posição horizontal" : "Horizontal position"} />
          </label>
          <label className="space-y-2">
            <span className="block text-xs text-white/65">{isPt ? "Mover na vertical" : "Move vertically"}</span>
            <input type="range" min="-100" max="100" value={position.y} onChange={(event) => setPosition((value) => ({ ...value, y: Number(event.target.value) }))} className="w-full accent-[var(--accent)]" aria-label={isPt ? "Posição vertical" : "Vertical position"} />
          </label>
          <button type="button" onClick={() => { setZoom(1); setPosition({ x: 0, y: 0 }); }} className="min-h-10 self-end rounded-xl border border-white/10 px-3 text-xs text-white/65 transition hover:bg-white/5">
            {isPt ? "Centralizar" : "Center"}
          </button>
        </div> : null}

        {error ? <p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
        <footer className="mt-6 flex flex-col-reverse gap-2 border-t border-white/[0.08] pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="min-h-11 rounded-xl px-4 text-sm text-white/60 transition hover:bg-white/5 hover:text-white">
            {isPt ? "Cancelar" : "Cancel"}
          </button>
          <button type="button" onClick={applyCrop} disabled={applying || !imageSize.width} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[#17120a] transition hover:brightness-110 disabled:opacity-50">
            {applying ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            {isPt ? "Usar imagem" : "Use image"}
          </button>
        </footer>
      </section>
    </div>
  );
}
