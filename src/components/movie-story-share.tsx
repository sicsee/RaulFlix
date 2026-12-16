"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ImagePlus, Move, Share2, X, ZoomIn } from "lucide-react";
import { useToast } from "@/components/toast-provider";

type Props = {
  movieTitle: string;
  releaseYear: number | null;
  posterPath: string | null;
  backdropPath: string | null;
  rating: number;
  profileName: string;
  profileColor: string;
  profileAvatarUrl?: string | null;
};
type EditTarget = "background" | "content";
type Transform = { x: number; y: number; scale: number };
type Drag = { target: EditTarget; pointerX: number; pointerY: number; x: number; y: number };

const tmdbImage = (path: string | null, size: string) => path
  ? `/api/tmdb/image?path=${encodeURIComponent(path)}&size=${size}`
  : "";
const initialTransform: Transform = { x: 0, y: 0, scale: 1 };

export function MovieStoryShare(props: Props) {
  const [open, setOpen] = useState(false);
  const [customBackground, setCustomBackground] = useState<string | null>(null);
  const [target, setTarget] = useState<EditTarget>("content");
  const [backgroundTransform, setBackgroundTransform] = useState<Transform>(initialTransform);
  const [contentTransform, setContentTransform] = useState<Transform>(initialTransform);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const drag = useRef<Drag | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  useEffect(() => () => {
    if (customBackground?.startsWith("blob:")) URL.revokeObjectURL(customBackground);
  }, [customBackground]);

  const background = customBackground || tmdbImage(props.backdropPath || props.posterPath, props.backdropPath ? "w1280" : "w500");
  const poster = tmdbImage(props.posterPath, "w500");
  const score = props.rating.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  const currentTransform = target === "background" ? backgroundTransform : contentTransform;
  const setCurrentTransform = target === "background" ? setBackgroundTransform : setContentTransform;

  function chooseBackground(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Escolha um arquivo de imagem.");
      return;
    }
    if (customBackground?.startsWith("blob:")) URL.revokeObjectURL(customBackground);
    setCustomBackground(URL.createObjectURL(file));
    setBackgroundTransform(initialTransform);
  }

  function startDrag(event: PointerEvent, dragTarget: EditTarget) {
    event.preventDefault();
    event.stopPropagation();
    stageRef.current?.setPointerCapture(event.pointerId);
    const transform = dragTarget === "background" ? backgroundTransform : contentTransform;
    drag.current = { target: dragTarget, pointerX: event.clientX, pointerY: event.clientY, x: transform.x, y: transform.y };
  }

  function moveDrag(event: PointerEvent) {
    if (!drag.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const factor = 320 / rect.width;
    const next = {
      ...((drag.current.target === "background" ? backgroundTransform : contentTransform)),
      x: drag.current.x + (event.clientX - drag.current.pointerX) * factor,
      y: drag.current.y + (event.clientY - drag.current.pointerY) * factor,
    };
    if (drag.current.target === "background") setBackgroundTransform(next);
    else setContentTransform(next);
  }

  function endDrag() { drag.current = null; }

  async function downloadCard() {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas indisponível");
      const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Não foi possível carregar uma imagem do card."));
        image.src = src;
      });
      const drawCover = (image: HTMLImageElement, x: number, y: number, w: number, h: number) => {
        const scale = Math.max(w / image.width, h / image.height);
        const sw = w / scale;
        const sh = h / scale;
        ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
      };

      ctx.fillStyle = "#111315";
      ctx.fillRect(0, 0, 1080, 1920);
      if (background) {
        const bg = await loadImage(background);
        ctx.save();
        ctx.translate(540 + backgroundTransform.x * 3.375, 960 + backgroundTransform.y * 3.375);
        ctx.scale(backgroundTransform.scale, backgroundTransform.scale);
        drawCover(bg, -540, -960, 1080, 1920);
        ctx.restore();
      }
      const veil = ctx.createLinearGradient(0, 0, 0, 1920);
      veil.addColorStop(0, "rgba(9,11,13,.4)");
      veil.addColorStop(.38, "rgba(9,11,13,.22)");
      veil.addColorStop(.68, "rgba(9,11,13,.82)");
      veil.addColorStop(1, "rgba(9,11,13,.98)");
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, 1080, 1920);

      const posterImage = props.posterPath ? await loadImage(poster) : null;
      let avatarImage: HTMLImageElement | null = null;
      if (props.profileAvatarUrl && !avatarFailed) {
        try { avatarImage = await loadImage(props.profileAvatarUrl); } catch { setAvatarFailed(true); }
      }
      ctx.save();
      ctx.translate(540 + contentTransform.x * 3.375, 960 + contentTransform.y * 3.375);
      ctx.scale(contentTransform.scale, contentTransform.scale);
      const posterW = 660;
      const posterH = 990;
      const posterX = -posterW / 2;
      const posterY = -740;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(posterX, posterY, posterW, posterH, 24);
      ctx.clip();
      if (posterImage) drawCover(posterImage, posterX, posterY, posterW, posterH);
      else {
        ctx.fillStyle = "#282522";
        ctx.fillRect(posterX, posterY, posterW, posterH);
        ctx.fillStyle = "#F5F1EB";
        ctx.font = "600 38px Arial";
        ctx.textAlign = "center";
        ctx.fillText(props.movieTitle, 0, posterY + posterH / 2, posterW - 56);
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(posterX, posterY, posterW, posterH, 24);
      ctx.stroke();

      const avatarSize = 112;
      const avatarY = -816;
      ctx.beginPath();
      ctx.arc(0, avatarY + avatarSize / 2, avatarSize / 2 + 7, 0, Math.PI * 2);
      ctx.fillStyle = "#141619";
      ctx.fill();
      if (avatarImage) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
        ctx.clip();
        drawCover(avatarImage, -avatarSize / 2, avatarY, avatarSize, avatarSize);
        ctx.restore();
      } else {
        ctx.fillStyle = props.profileColor;
        ctx.font = "600 52px Arial";
        ctx.textAlign = "center";
        ctx.fillText(props.profileName.slice(0, 1), 0, avatarY + 73);
      }

      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(245,241,235,.72)";
      ctx.font = "500 27px Arial";
      ctx.fillText(props.profileName.toLocaleUpperCase("pt-BR"), 0, 360);
      ctx.fillStyle = "#F5F1EB";
      ctx.font = "600 54px Arial";
      ctx.fillText(props.movieTitle, 0, 442, 900);
      if (props.releaseYear) {
        ctx.fillStyle = "rgba(245,241,235,.58)";
        ctx.font = "400 27px Arial";
        ctx.fillText(String(props.releaseYear), 0, 490);
      }

      // Keep the rating clean: a prominent value with a quiet denominator.
      ctx.fillStyle = "#F5F1EB";
      ctx.font = "700 136px Arial";
      const scoreWidth = ctx.measureText(score).width;
      const denominator = "/10";
      ctx.font = "500 42px Arial";
      const denominatorWidth = ctx.measureText(denominator).width;
      const ratingStart = -(scoreWidth + denominatorWidth + 12) / 2;
      ctx.textAlign = "left";
      ctx.font = "700 136px Arial";
      ctx.fillText(score, ratingStart, 686);
      ctx.fillStyle = "rgba(245,241,235,.58)";
      ctx.font = "500 42px Arial";
      ctx.fillText(denominator, ratingStart + scoreWidth + 12, 686);
      ctx.textAlign = "center";
      ctx.shadowBlur = 0;

      ctx.fillStyle = "rgba(245,241,235,.5)";
      ctx.font = "600 30px Arial";
      ctx.fillText("RAULFLIX", 0, 860);
      ctx.fillStyle = "#C9A96E";
      ctx.fillRect(-44, 892, 88, 3);
      ctx.restore();

      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Falha ao gerar imagem")), "image/png"));
      const fileName = `raulflix-${props.movieTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `RaulFlix · ${props.movieTitle}` });
          toast.success("Imagem compartilhada.");
        } catch (shareError) {
          if (shareError instanceof Error && shareError.name === "AbortError") return;
          if (!(shareError instanceof Error) || shareError.name !== "SecurityError") throw shareError;
          const fallbackUrl = URL.createObjectURL(blob);
          const fallbackLink = document.createElement("a");
          fallbackLink.href = fallbackUrl;
          fallbackLink.download = fileName;
          fallbackLink.click();
          window.setTimeout(() => URL.revokeObjectURL(fallbackUrl), 1000);
          toast.info("Este navegador bloqueou o compartilhamento nesta conexão. A imagem foi baixada para você compartilhar manualmente.");
        }
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast.success("Imagem pronta para salvar ou compartilhar.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast.error(error instanceof Error ? error.message : "Não foi possível gerar a imagem.");
    }
  }

  const previewBgTransform = `translate(${backgroundTransform.x}px, ${backgroundTransform.y}px) scale(${backgroundTransform.scale})`;
  const previewContentTransform = `translate(${contentTransform.x}px, ${contentTransform.y}px) scale(${contentTransform.scale})`;
  const sliderMin = target === "background" ? 1 : 0.65;
  const sliderMax = target === "background" ? 2.5 : 1.4;
  const sliderStep = target === "background" ? 0.05 : 0.05;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#C9A96E]/25 bg-[#C9A96E]/10 px-3.5 text-sm font-medium text-[#E8C97A] transition hover:bg-[#C9A96E]/15">
        <Share2 className="h-4 w-4" /> Compartilhar nota
      </button>
      {open ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label="Compartilhar avaliação">
          <div className="flex max-h-[96dvh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111315] shadow-2xl sm:rounded-3xl md:flex-row">
            <div className="flex min-h-0 flex-[0_0_auto] items-center justify-center overflow-hidden bg-[#08090a] p-2 sm:min-h-0 sm:flex-1 sm:overflow-auto sm:p-6">
              <div
                ref={stageRef}
                className="relative h-[43dvh] max-h-[520px] aspect-[9/16] w-auto max-w-full touch-none select-none overflow-hidden rounded-xl border border-white/10 bg-[#111315] shadow-2xl sm:h-auto sm:w-full sm:max-w-[320px] sm:rounded-2xl md:max-w-[390px] xl:max-w-[430px]"
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                {background ? <img src={background} alt="" draggable={false} onPointerDown={(event) => startDrag(event, "background")} className={`absolute inset-0 h-full w-full object-cover ${target === "background" ? "cursor-move" : "pointer-events-none"}`} style={{ transform: previewBgTransform }} /> : null}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-black/20 to-[#090b0d]" />
                <div onPointerDown={(event) => startDrag(event, "content")} className={`absolute inset-0 ${target === "content" ? "cursor-move" : "pointer-events-none"}`} style={{ transform: previewContentTransform, transformOrigin: "center center" }}>
                  <div className="absolute left-1/2 top-[11.45%] aspect-[2/3] w-[61.1%] -translate-x-1/2 overflow-hidden rounded-lg border border-white/20 shadow-xl">
                    {poster ? <img src={poster} alt={props.movieTitle} draggable={false} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center bg-[#282522] p-3 text-center text-sm">{props.movieTitle}</div>}
                  </div>
                  <div className="absolute left-1/2 top-[7.5%] grid h-[5.85%] w-[18%] -translate-x-1/2 place-items-center overflow-hidden rounded-full border-[3px] border-[#141619] bg-[#141619] shadow-lg" style={{ backgroundColor: !props.profileAvatarUrl || avatarFailed ? props.profileColor : "#141619" }}>
                    {props.profileAvatarUrl && !avatarFailed ? <img src={props.profileAvatarUrl} alt={`Foto de ${props.profileName}`} onError={() => setAvatarFailed(true)} className="h-full w-full object-cover" /> : <span className="text-base font-semibold text-[#171512]">{props.profileName.slice(0, 1)}</span>}
                  </div>
                  <div className="absolute inset-0 text-center">
                    <p className="absolute inset-x-3 top-[68.75%] text-[9px] font-medium uppercase tracking-[.2em] text-white/70">{props.profileName}</p>
                    <h3 className="absolute inset-x-3 top-[72.5%] line-clamp-2 text-xl font-semibold text-white">{props.movieTitle}</h3>
                    {props.releaseYear ? <p className="absolute inset-x-3 top-[78%] text-xs text-white/55">{props.releaseYear}</p> : null}
                    <div className="absolute inset-x-3 top-[80.5%] flex items-baseline justify-center gap-1 text-[#F5F1EB]">
                      <span className="text-5xl font-bold leading-none">{score}</span>
                      <span className="text-base font-medium text-white/55">/10</span>
                    </div>
                    <p className="absolute inset-x-3 top-[94%] text-[10px] font-semibold tracking-[.18em] text-white/50">RAULFLIX</p>
                  </div>
                </div>
                {target === "background" ? <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-[10px] text-white/75">Arraste para ajustar o fundo</div> : <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-[10px] text-white/75">Arraste para mover o conteúdo</div>}
              </div>
            </div>
            <div className="max-h-[48dvh] w-full shrink-0 overflow-y-auto border-t border-white/10 p-3 sm:max-h-none sm:p-6 md:w-96 md:border-l md:border-t-0">
              <div className="flex items-center justify-between">
                <div><p className="text-xs uppercase tracking-[.18em] text-[#A9A198]">Prévia do story</p><h2 className="mt-1 text-lg font-semibold text-white">Ajuste a composição</h2></div>
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Fechar"><X className="h-5 w-5" /></button>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setTarget("background")} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border text-sm ${target === "background" ? "border-[#C9A96E]/50 bg-[#C9A96E]/10 text-white" : "border-white/10 text-white/60"}`}><ImagePlus className="h-4 w-4" /> Fundo</button>
                <button type="button" onClick={() => setTarget("content")} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border text-sm ${target === "content" ? "border-[#C9A96E]/50 bg-[#C9A96E]/10 text-white" : "border-white/10 text-white/60"}`}><Move className="h-4 w-4" /> Conteúdo</button>
              </div>
              <label className="mt-5 block text-xs font-medium text-white/60" htmlFor="story-scale"><span className="flex items-center justify-between"><span className="inline-flex items-center gap-2"><ZoomIn className="h-4 w-4" /> Tamanho de {target === "background" ? "fundo" : "conteúdo"}</span><span>{Math.round(currentTransform.scale * 100)}%</span></span></label>
              <input id="story-scale" type="range" min={sliderMin} max={sliderMax} step={sliderStep} value={currentTransform.scale} onChange={(event) => setCurrentTransform((current) => ({ ...current, scale: Number(event.target.value) }))} className="mt-3 w-full accent-[#E8B84E]" />
              <button type="button" onClick={() => setCurrentTransform(initialTransform)} className="mt-2 text-xs text-[#E8C97A] hover:text-[#F2C45F]">Redefinir posição e tamanho</button>
              <p className="mt-2 text-xs leading-relaxed text-white/40">Arraste a imagem ou o conteúdo na prévia. Use o controle para ajustar o tamanho.</p>
              <div className="mt-5 space-y-2">
                <p className="text-xs font-medium text-white/60">Imagem de fundo</p>
                <p className="text-xs leading-relaxed text-white/40">{customBackground ? "Imagem escolhida para este story." : "Usando uma imagem do filme."}</p>
                <label htmlFor="story-background" className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 px-3 text-sm text-white/75 transition hover:bg-white/5"><ImagePlus className="h-4 w-4" /> Escolher outra imagem</label>
                <input id="story-background" type="file" accept="image/*" className="sr-only" onChange={(event) => chooseBackground(event.target.files?.[0])} />
                {customBackground ? <button type="button" onClick={() => { if (customBackground.startsWith("blob:")) URL.revokeObjectURL(customBackground); setCustomBackground(null); setBackgroundTransform(initialTransform); }} className="w-full text-center text-xs text-[#E8C97A]">Voltar à imagem do filme</button> : null}
              </div>
              <button type="button" onClick={() => void downloadCard()} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E8B84E] px-4 text-sm font-semibold text-[#171512] transition hover:bg-[#f0c665]"><Share2 className="h-4 w-4" /> Compartilhar / salvar imagem</button>
              <p className="mt-3 text-center text-[11px] leading-relaxed text-white/40">No menu do celular, escolha Instagram ou Salvar Imagem.</p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
