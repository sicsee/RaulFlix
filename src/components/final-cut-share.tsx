"use client";

import { Download, Loader2, Share2, Video, X } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/toast-provider";

type Movie = { posterPath: string | null; rating: number | null };
type Props = {
  monthLabel: string;
  profileName: string;
  watchedCount: number;
  totalMinutes: number;
  averageRating: number | null;
  favoriteGenre: string | null;
  watchedMovies: Movie[];
  topMovies: Movie[];
};

function imageUrl(path: string | null, size = "w500") {
  return path ? `/api/tmdb/image?path=${encodeURIComponent(path)}&size=${size}` : null;
}

function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h${rest ? ` ${rest}m` : ""}` : `${rest} min`;
}

function backgroundMovies(movies: Movie[]) {
  const withPosters = movies.filter((movie) => movie.posterPath);
  if (withPosters.length <= 6) return withPosters;
  return Array.from({ length: 6 }, (_, index) => withPosters[Math.floor(index * (withPosters.length - 1) / 5)]);
}

export function FinalCutShare(props: Props) {
  const [open, setOpen] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const toast = useToast();

  async function downloadStory(asVideo = false) {
    if (asVideo) setVideoBusy(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Não foi possível criar a imagem.");
      const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Não foi possível carregar um pôster da retrospectiva."));
        image.src = src;
      });
      const drawCover = (context: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) => {
        const scale = Math.max(width / image.width, height / image.height);
        const cropWidth = width / scale;
        const cropHeight = height / scale;
        context.drawImage(image, (image.width - cropWidth) / 2, (image.height - cropHeight) / 2, cropWidth, cropHeight, x, y, width, height);
      };

      ctx.fillStyle = "#161411";
      ctx.fillRect(0, 0, 1080, 1920);
      const backgroundAssets = await Promise.all(backgroundMovies(props.watchedMovies).map(async (movie) => {
        const src = imageUrl(movie.posterPath);
        return src ? loadImage(src).catch(() => null) : null;
      }));
      const usableBackgrounds = backgroundAssets.filter((image): image is HTMLImageElement => image !== null);
      if (usableBackgrounds.length === 1) drawCover(ctx, usableBackgrounds[0], 0, 0, 1080, 1920);
      else usableBackgrounds.forEach((image, index) => drawCover(ctx, image, (index % 2) * 540, Math.floor(index / 2) * 640, 540, 640));
      const shade = ctx.createLinearGradient(0, 0, 0, 1920);
      shade.addColorStop(0, "rgba(10,11,13,.5)");
      shade.addColorStop(.42, "rgba(10,11,13,.72)");
      shade.addColorStop(1, "rgba(10,11,13,.98)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 1080, 1920);

      ctx.textAlign = "center";
      ctx.fillStyle = "#E8B84E";
      ctx.font = "600 30px Arial";
      ctx.fillText("RAULFLIX  /  MEU MÊS EM FILMES", 540, 160);
      ctx.fillStyle = "#F5F1EB";
      ctx.font = "600 52px Arial";
      ctx.fillText(props.monthLabel.toLocaleUpperCase("pt-BR"), 540, 232);
      ctx.fillStyle = "rgba(245,241,235,.7)";
      ctx.font = "400 30px Arial";
      ctx.fillText(props.profileName, 540, 290);

      ctx.fillStyle = "#F5F1EB";
      ctx.font = "700 170px Arial";
      ctx.fillText(String(props.watchedCount), 540, 550);
      ctx.fillStyle = "rgba(245,241,235,.7)";
      ctx.font = "500 27px Arial";
      ctx.fillText(props.watchedCount === 1 ? "FILME ASSISTIDO" : "FILMES ASSISTIDOS", 540, 602);

      const stats = [
        { value: formatMinutes(props.totalMinutes), label: "TEMPO DE TELA" },
        { value: props.averageRating == null ? "—" : props.averageRating.toLocaleString("pt-BR", { maximumFractionDigits: 1 }), label: "NOTA MÉDIA" },
        { value: props.favoriteGenre ?? "—", label: "GÊNERO DO MÊS" },
      ];
      const statWidth = 300;
      stats.forEach((stat, index) => {
        const x = 540 + (index - 1) * 330;
        ctx.fillStyle = "rgba(12,14,16,.55)";
        ctx.beginPath();
        ctx.roundRect(x - statWidth / 2, 690, statWidth, 158, 20);
        ctx.fill();
        ctx.fillStyle = "#E8C97A";
        ctx.font = stat.value.length > 10 ? "600 28px Arial" : "600 42px Arial";
        ctx.fillText(stat.value, x, 755, statWidth - 24);
        ctx.fillStyle = "rgba(245,241,235,.55)";
        ctx.font = "500 18px Arial";
        ctx.fillText(stat.label, x, 805);
      });

      ctx.fillStyle = "rgba(245,241,235,.75)";
      ctx.font = "500 22px Arial";
      ctx.fillText("AS NOTAS DO MÊS", 540, 960);
      const films = props.topMovies.slice(0, 3);
      const cardWidth = films.length === 1 ? 360 : 260;
      const posterHeight = cardWidth * 1.5;
      const gap = 28;
      const totalWidth = films.length * cardWidth + Math.max(0, films.length - 1) * gap;
      const startX = (1080 - totalWidth) / 2;
      const cardAssets = await Promise.all(films.map(async (movie) => {
        const src = imageUrl(movie.posterPath);
        return src ? loadImage(src).catch(() => null) : null;
      }));
      const baseStill = await createImageBitmap(canvas);
      const drawHighlightCards = (context: CanvasRenderingContext2D, elapsed: number | null) => {
        films.forEach((movie, index) => {
          const startAt = 450 + index * 850;
          const appear = elapsed == null ? 1 : Math.max(0, Math.min(1, (elapsed - startAt) / 550));
          if (appear <= 0) return;
          const x = startX + index * (cardWidth + gap);
          const y = 1010 + (1 - appear) * 75;
          context.save();
          context.globalAlpha = appear;
          context.beginPath();
          context.roundRect(x, y, cardWidth, posterHeight, 16);
          context.clip();
          if (cardAssets[index]) drawCover(context, cardAssets[index]!, x, y, cardWidth, posterHeight);
          else {
            context.fillStyle = "#292622";
            context.fillRect(x, y, cardWidth, posterHeight);
          }
          const ratingShade = context.createLinearGradient(0, y + posterHeight * .55, 0, y + posterHeight);
          ratingShade.addColorStop(0, "rgba(8,9,11,0)");
          ratingShade.addColorStop(1, "rgba(8,9,11,.9)");
          context.fillStyle = ratingShade;
          context.fillRect(x, y + posterHeight * .55, cardWidth, posterHeight * .45);
          context.textAlign = "center";
          context.fillStyle = "#F5F1EB";
          context.font = "700 48px Arial";
          context.fillText(movie.rating == null ? "—" : movie.rating.toLocaleString("pt-BR", { maximumFractionDigits: 1 }), x + cardWidth / 2, y + posterHeight - 42);
          context.fillStyle = "rgba(245,241,235,.66)";
          context.font = "500 19px Arial";
          context.fillText("/10", x + cardWidth / 2, y + posterHeight - 15);
          context.restore();
        });
      };
      drawHighlightCards(ctx, null);

      ctx.fillStyle = "rgba(245,241,235,.35)";
      ctx.font = "600 25px Arial";
      ctx.fillText("UM MÊS EM FILMES", 540, 1810);
      let blob: Blob;
      let extension = "png";
      if (asVideo) {
        if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") {
          throw new Error("Este navegador não oferece exportação de vídeo. Você ainda pode baixar a imagem PNG.");
        }
        const supportedMime = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"]
          .find((mime) => MediaRecorder.isTypeSupported(mime));
        if (!supportedMime) throw new Error("Este navegador não oferece um formato de vídeo compatível. Baixe a imagem PNG.");
        extension = supportedMime.includes("mp4") ? "mp4" : "webm";
        const motionCanvas = document.createElement("canvas");
        motionCanvas.width = canvas.width;
        motionCanvas.height = canvas.height;
        const motionContext = motionCanvas.getContext("2d");
        if (!motionContext) throw new Error("Não foi possível preparar o vídeo.");
        const stream = motionCanvas.captureStream(30);
        const recorder = new MediaRecorder(stream, { mimeType: supportedMime, videoBitsPerSecond: 5_000_000 });
        const recorded = new Promise<Blob>((resolve, reject) => {
          const chunks: BlobPart[] = [];
          recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
          recorder.onerror = () => reject(new Error("O navegador interrompeu a gravação do vídeo."));
          recorder.onstop = () => resolve(new Blob(chunks, { type: supportedMime }));
        });
        recorder.start(250);
        const duration = 4300;
        let startedAt: number | null = null;
        await new Promise<void>((resolve) => {
          const drawFrame = (timestamp: number) => {
            if (startedAt == null) startedAt = timestamp;
            const elapsed = timestamp - startedAt;
            motionContext.clearRect(0, 0, canvas.width, canvas.height);
            motionContext.drawImage(baseStill, 0, 0);
            drawHighlightCards(motionContext, elapsed);
            if (elapsed < duration) requestAnimationFrame(drawFrame);
            else {
              recorder.stop();
              resolve();
            }
          };
          requestAnimationFrame(drawFrame);
        });
        blob = await recorded;
        baseStill.close();
        stream.getTracks().forEach((track) => track.stop());
      } else {
        blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Falha ao gerar o story.")), "image/png"));
        baseStill.close();
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `raulflix-meu-mes-em-filmes-${props.monthLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${extension}`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(asVideo ? `Vídeo baixado em ${extension.toUpperCase()}.` : "Imagem do resumo baixada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível gerar o story.");
    } finally {
      if (asVideo) setVideoBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#17130c] transition hover:brightness-110">
        <Share2 className="h-4 w-4" /> Compartilhar no story
      </button>
      {open ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label="Compartilhar Meu mês em filmes">
          <div className="flex max-h-[96dvh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#111315] shadow-2xl md:flex-row">
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#08090a] p-3 sm:p-6">
              <div className="relative aspect-[9/16] w-full max-w-[310px] overflow-hidden rounded-2xl border border-white/10 bg-[#171411] shadow-2xl">
                <div className="absolute inset-0 grid grid-cols-2 grid-rows-3">
                  {backgroundMovies(props.watchedMovies).map((movie, index) => <div key={`${movie.posterPath}-${index}`} className="relative overflow-hidden bg-[#171411]">{movie.posterPath ? <img src={imageUrl(movie.posterPath)!} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}</div>)}
                </div>
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/60 to-[#090b0d]" />
                <div className="absolute inset-x-4 top-[9%] text-center">
                  <p className="text-[9px] font-semibold tracking-[.2em] text-[#E8C97A]">RAULFLIX / MEU MÊS EM FILMES</p>
                  <p className="mt-2 text-xs font-medium uppercase tracking-[.16em] text-white/80">{props.monthLabel}</p>
                  <p className="mt-1 text-[10px] text-white/60">{props.profileName}</p>
                  <p className="mt-6 text-6xl font-bold leading-none text-white">{props.watchedCount}</p>
                  <p className="mt-2 text-[9px] tracking-[.16em] text-white/65">FILMES ASSISTIDOS</p>
                  <div className="mt-5 grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded-lg bg-black/30 px-1 py-2"><p className="text-sm font-semibold text-[#E8C97A]">{formatMinutes(props.totalMinutes)}</p><p className="mt-1 text-[7px] text-white/55">TEMPO</p></div>
                    <div className="rounded-lg bg-black/30 px-1 py-2"><p className="text-sm font-semibold text-[#E8C97A]">{props.averageRating?.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) ?? "—"}</p><p className="mt-1 text-[7px] text-white/55">MÉDIA</p></div>
                    <div className="rounded-lg bg-black/30 px-1 py-2"><p className="truncate text-xs font-semibold text-[#E8C97A]">{props.favoriteGenre ?? "—"}</p><p className="mt-1 text-[7px] text-white/55">GÊNERO</p></div>
                  </div>
                </div>
                <div className="absolute inset-x-3 bottom-[8%] flex justify-center gap-2">
                  {props.topMovies.slice(0, 3).map((movie, index) => <div key={`${movie.posterPath}-${index}`} className="relative w-[28%] overflow-hidden rounded-md border border-white/15 bg-black/30 text-center"><div className="aspect-[2/3]">{movie.posterPath ? <img src={imageUrl(movie.posterPath)!} alt="" className="h-full w-full object-cover" /> : null}</div><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent pb-1 pt-5 text-base font-bold text-white">{movie.rating?.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) ?? "—"}<span className="text-[7px] font-medium text-white/70">/10</span></div></div>)}
                </div>
                <p className="absolute inset-x-0 bottom-[2%] text-center text-[8px] font-semibold tracking-[.2em] text-white/40">UM MÊS EM FILMES</p>
              </div>
            </div>
              <div className="flex w-full shrink-0 flex-col justify-between border-t border-white/10 p-5 sm:p-7 md:w-80 md:border-l md:border-t-0">
              <div className="flex items-start justify-between">
                <div><p className="text-xs uppercase tracking-[.18em] text-white/45">Retrospectiva mensal</p><h2 className="mt-2 text-xl font-semibold text-white">Prévia para Story</h2></div>
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Fechar"><X className="h-5 w-5" /></button>
              </div>
              <div className="my-6 space-y-3 text-sm leading-relaxed text-white/55">
                <p>Os pôsteres dos filmes assistidos no mês formam o fundo da composição.</p>
                <p>No vídeo, as avaliações entram uma a uma sobre os pôsteres. Os títulos ficam fora da imagem.</p>
              </div>
              <div className="space-y-2">
                <button type="button" onClick={() => void downloadStory(true)} disabled={videoBusy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#17130c] transition hover:brightness-110 disabled:opacity-60">{videoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}{videoBusy ? "Gerando vídeo…" : "Baixar vídeo animado"}</button>
                <button type="button" onClick={() => void downloadStory()} disabled={videoBusy} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-white/70 transition hover:bg-white/[0.05] disabled:opacity-60"><Download className="h-4 w-4" /> Baixar imagem PNG</button>
                <p className="pt-1 text-center text-[11px] text-white/40">As notas e os pôsteres entram em sequência. O formato depende do navegador.</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
