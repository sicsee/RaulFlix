"use client";

import { Download, Share2, X } from "lucide-react";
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
  backgroundImage: string | null;
};

function imageUrl(path: string | null, size = "w500") {
  return path ? `/api/tmdb/image?path=${encodeURIComponent(path)}&size=${size}` : null;
}

function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h${rest ? ` ${rest}m` : ""}` : `${rest} min`;
}

export function FinalCutShare(props: Props) {
  const [open, setOpen] = useState(false);
  const toast = useToast();

  async function downloadStory() {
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

      const background = ctx.createLinearGradient(0, 0, 1080, 1920);
      background.addColorStop(0, "#191816");
      background.addColorStop(.55, "#111316");
      background.addColorStop(1, "#0b0c0e");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (props.backgroundImage) {
        const backdrop = await loadImage(props.backgroundImage).catch(() => null);
        if (backdrop) {
          ctx.save();
          ctx.globalAlpha = .14;
          ctx.filter = "brightness(.72) saturate(.68)";
          drawCover(ctx, backdrop, 0, 0, canvas.width, canvas.height);
          ctx.restore();
        }
      }
      const glow = ctx.createRadialGradient(850, 300, 20, 850, 300, 700);
      glow.addColorStop(0, "rgba(201,169,110,.16)");
      glow.addColorStop(1, "rgba(201,169,110,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.textAlign = "center";
      ctx.fillStyle = "#E8B84E";
      ctx.font = "600 30px Arial";
      ctx.fillText("RAULFLIX  /  MEU MÊS EM FILMES", 540, 118);
      ctx.fillStyle = "#F5F1EB";
      ctx.font = "600 52px Arial";
      ctx.fillText(props.monthLabel.toLocaleUpperCase("pt-BR"), 540, 185);
      ctx.fillStyle = "rgba(245,241,235,.7)";
      ctx.font = "400 30px Arial";
      ctx.fillText(props.profileName, 540, 235);

      ctx.fillStyle = "#F5F1EB";
      ctx.font = "700 170px Arial";
      ctx.textBaseline = "middle";
      ctx.fillText(String(props.watchedCount), 540, 365);
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "rgba(245,241,235,.7)";
      ctx.font = "500 27px Arial";
      ctx.fillText(props.watchedCount === 1 ? "FILME ASSISTIDO" : "FILMES ASSISTIDOS", 540, 485);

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
        ctx.roundRect(x - statWidth / 2, 560, statWidth, 168, 22);
        ctx.fill();
        ctx.fillStyle = "#E8C97A";
        ctx.font = stat.value.length > 10 ? "600 28px Arial" : "600 42px Arial";
        ctx.fillText(stat.value, x, 632, statWidth - 24);
        ctx.fillStyle = "rgba(245,241,235,.55)";
        ctx.font = "500 18px Arial";
        ctx.fillText(stat.label, x, 688);
      });

      ctx.fillStyle = "rgba(245,241,235,.75)";
      ctx.font = "500 22px Arial";
      ctx.fillText("AS NOTAS DO MÊS", 540, 850);
      const films = props.topMovies.slice(0, 3);
      const cardWidth = films.length === 1 ? 400 : films.length === 2 ? 330 : 290;
      const posterHeight = cardWidth * 1.5;
      const gap = 34;
      const totalWidth = films.length * cardWidth + Math.max(0, films.length - 1) * gap;
      const startX = (1080 - totalWidth) / 2;
      const cardAssets = await Promise.all(films.map(async (movie) => {
        const src = imageUrl(movie.posterPath);
        return src ? loadImage(src).catch(() => null) : null;
      }));
      const filmStripY = 1118;
      ctx.fillStyle = "rgba(214,166,64,.78)";
      ctx.beginPath();
      ctx.roundRect(38, filmStripY, canvas.width - 76, 38, 12);
      ctx.fill();
      for (let x = 52; x <= 1000; x += 44) {
        ctx.fillStyle = "rgba(20,19,16,.72)";
        ctx.beginPath();
        ctx.roundRect(x, filmStripY + 7, 22, 8, 3);
        ctx.roundRect(x, filmStripY + 23, 22, 8, 3);
        ctx.fill();
      }
      const drawHighlightCards = (context: CanvasRenderingContext2D) => {
        films.forEach((movie, index) => {
          const x = startX + index * (cardWidth + gap);
          const y = 910;
          context.save();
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
          context.strokeStyle = "rgba(232,201,122,.34)";
          context.lineWidth = 2;
          context.beginPath();
          context.roundRect(x, y, cardWidth, posterHeight, 16);
          context.stroke();
          context.restore();
        });
      };
      drawHighlightCards(ctx);

      ctx.fillStyle = "rgba(245,241,235,.35)";
      ctx.font = "600 25px Arial";
      ctx.fillText("UM MÊS EM FILMES", 540, 1810);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Falha ao gerar o story.")), "image/png"));
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `raulflix-meu-mes-em-filmes-${props.monthLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Imagem do resumo baixada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível gerar o story.");
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#17130c] transition hover:brightness-110">
        <Share2 className="h-4 w-4" /> Compartilhar no story
      </button>
      {open ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label="Compartilhar Meu mês em filmes">
          <div className="flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111315] shadow-2xl sm:rounded-3xl md:flex-row">
            <div className="flex h-[50dvh] min-h-0 shrink-0 items-center justify-center overflow-hidden bg-[#08090a] p-2 sm:h-auto sm:min-h-0 sm:flex-1 sm:p-6">
              <div className="relative h-full max-w-full aspect-[9/16] overflow-hidden rounded-xl border border-white/10 bg-[#171411] shadow-2xl sm:h-auto sm:w-full sm:max-w-[310px] sm:rounded-2xl">
                {props.backgroundImage ? <img src={props.backgroundImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[.22]" /> : null}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_18%,rgba(201,169,110,.16),transparent_38%),linear-gradient(145deg,rgba(25,24,22,.78),rgba(17,19,22,.72)_58%,rgba(9,11,13,.68))]" />
                <div className="absolute inset-x-4 top-[9%] text-center final-cut-story-copy">
                  <p className="text-[9px] font-semibold tracking-[.2em] text-[#E8C97A]">RAULFLIX / MEU MÊS EM FILMES</p>
                  <p className="mt-2 text-xs font-medium uppercase tracking-[.16em] text-white/80 final-cut-story-month">{props.monthLabel}</p>
                  <p className="mt-1 text-[10px] text-white/60 final-cut-story-profile">{props.profileName}</p>
                  <p className="mt-3 inline-block px-2 py-1 text-5xl font-bold leading-[1.12] text-white final-cut-story-count sm:mt-6 sm:text-6xl">{props.watchedCount}</p>
                  <p className="mt-1 text-[8px] tracking-[.16em] text-white/65 final-cut-story-count-label sm:mt-2 sm:text-[9px]">FILMES ASSISTIDOS</p>
                  <div className="mt-3 grid grid-cols-3 gap-1.5 text-center final-cut-story-stats sm:mt-5 sm:gap-2">
                    <div className="min-w-0 rounded-lg border border-white/10 bg-[#101214]/75 px-1 py-1.5 sm:py-2.5"><p className="text-xs font-semibold text-[#E8C97A] sm:text-sm">{formatMinutes(props.totalMinutes)}</p><p className="mt-1 text-[6px] tracking-wider text-white/55 sm:text-[7px]">TEMPO</p></div>
                    <div className="min-w-0 rounded-lg border border-white/10 bg-[#101214]/75 px-1 py-1.5 sm:py-2.5"><p className="text-xs font-semibold text-[#E8C97A] sm:text-sm">{props.averageRating?.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) ?? "—"}</p><p className="mt-1 text-[6px] tracking-wider text-white/55 sm:text-[7px]">MÉDIA</p></div>
                    <div className="min-w-0 rounded-lg border border-white/10 bg-[#101214]/75 px-1 py-1.5 sm:py-2.5"><p className="truncate text-[10px] font-semibold text-[#E8C97A] sm:text-xs">{props.favoriteGenre ?? "—"}</p><p className="mt-1 text-[6px] tracking-wider text-white/55 sm:text-[7px]">GÊNERO</p></div>
                  </div>
                </div>
                <div className="absolute inset-x-4 bottom-[8%] flex justify-center gap-2.5 final-cut-story-movies">
                  <div aria-hidden="true" className="absolute left-[5%] right-[5%] top-1/2 h-2 -translate-y-1/2 rounded-full bg-[#D6A640]/75" />
                  {props.topMovies.slice(0, 3).map((movie, index) => <div key={`${movie.posterPath}-${index}`} className="final-cut-story-movie relative w-[28%] overflow-hidden rounded-xl border border-[#E8C97A]/25 bg-[#101214] shadow-xl"><div className="aspect-[2/3]">{movie.posterPath ? <img src={imageUrl(movie.posterPath)!} alt="" className="h-full w-full object-cover" /> : null}</div><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent px-1 pb-2 pt-7 text-center text-base font-bold text-white">{movie.rating?.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) ?? "—"}<span className="ml-0.5 text-[8px] font-medium text-white/70">/10</span></div></div>)}
                </div>
                <p className="absolute inset-x-0 bottom-[2%] text-center text-[8px] font-semibold tracking-[.2em] text-white/40 final-cut-story-footer">UM MÊS EM FILMES</p>
              </div>
            </div>
              <div className="flex max-h-[37dvh] w-full shrink-0 flex-col gap-3 overflow-y-auto border-t border-white/10 p-3 sm:max-h-none sm:gap-5 sm:p-7 md:w-80 md:border-l md:border-t-0">
              <div className="flex items-start justify-between">
                <div><p className="text-xs uppercase tracking-[.18em] text-white/45">Retrospectiva mensal</p><h2 className="mt-2 text-xl font-semibold text-white">Prévia para Story</h2></div>
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Fechar"><X className="h-5 w-5" /></button>
              </div>
              <div className="hidden space-y-3 text-sm leading-relaxed text-white/55 sm:block sm:py-2">
                <p>O fundo usa a imagem de um filme favorito, ou do filme mais bem avaliado, com opacidade baixa.</p>
                <p>As notas aparecem nos destaques; os títulos ficam fora da imagem para manter o story limpo.</p>
              </div>
              <div className="space-y-2">
                <button type="button" onClick={() => void downloadStory()} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#17130c] transition hover:brightness-110 sm:min-h-12"><Download className="h-4 w-4" /> Baixar imagem PNG</button>
                <p className="pt-1 text-center text-[11px] text-white/40">Imagem vertical em alta resolução, pronta para publicar no story.</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
