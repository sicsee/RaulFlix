"use client";

import { useState } from "react";
import { FileUp, LoaderCircle } from "lucide-react";
import { useToast } from "@/components/toast-provider";

type ImportRow = { title: string; year: number | null; watchedDate: string };
type Props = { accountProfile: "nicolas" | "ester"; canChooseProfile: boolean };

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); if (row.some((value) => value.trim())) rows.push(row); row = []; cell = "";
    } else cell += char;
  }
  row.push(cell); if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

export function LetterboxdImport({ accountProfile, canChooseProfile }: Props) {
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [profile, setProfile] = useState(accountProfile);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<{ imported: number; skipped: number; unmatched: string[] } | null>(null);
  const toast = useToast();

  async function readFile(file?: File) {
    if (!file) return;
    const parsed = parseCsv(await file.text());
    if (parsed.length < 2) { toast.error("O CSV não tem linhas de diário para importar."); return; }
    const headers = parsed[0].map((value) => value.trim().replace(/^\uFEFF/, "").toLowerCase());
    const titleIndex = headers.indexOf("name") >= 0 ? headers.indexOf("name") : headers.indexOf("title");
    const yearIndex = headers.indexOf("year");
    const dateIndex = headers.indexOf("watched date") >= 0 ? headers.indexOf("watched date") : headers.indexOf("date");
    if (titleIndex < 0 || dateIndex < 0) { toast.error("Selecione o diary.csv exportado pelo Letterboxd."); return; }
    const importedRows = parsed.slice(1).flatMap((cells) => {
      const title = cells[titleIndex]?.trim();
      const date = cells[dateIndex]?.trim();
      if (!title || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
      const year = Number(cells[yearIndex]);
      return [{ title, year: Number.isFinite(year) && year > 1800 ? year : null, watchedDate: date }];
    });
    setRows(importedRows);
    setFileName(file.name);
    setSummary(null);
    if (!importedRows.length) toast.error("Não encontrei filmes com uma data válida nesse arquivo.");
  }

  async function importRows() {
    setBusy(true);
    try {
      const response = await fetch("/api/import/letterboxd", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, entries: rows }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível importar o diário.");
      setSummary(data);
      toast.success(`${data.imported} ${data.imported === 1 ? "filme importado" : "filmes importados"}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao importar.");
    } finally { setBusy(false); }
  }

  return (
    <section className="panel space-y-5 p-5 sm:p-6">
      <div>
        <h2 className="font-semibold">1. Escolha o diary.csv</h2>
        <p className="mt-1 text-sm text-white/50">No arquivo ZIP exportado do Letterboxd, use o arquivo <code>diary.csv</code>.</p>
      </div>
      <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 px-4 text-sm text-white/75 hover:border-[#C9A96E]/50 hover:bg-white/[0.03]">
        <FileUp size={18} className="text-[#C9A96E]" /> {fileName || "Selecionar diary.csv"}
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(event) => void readFile(event.target.files?.[0])} />
      </label>
      {canChooseProfile ? <label className="block text-sm text-white/60">Perfil de destino<select value={profile} onChange={(event) => setProfile(event.target.value as "nicolas" | "ester")} className="input-base select-base mt-2 w-full"><option value="nicolas">Nicolas</option><option value="ester">Ester</option></select></label> : null}
      {rows.length ? <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4"><p className="font-medium">{rows.length} {rows.length === 1 ? "registro encontrado" : "registros encontrados"}</p><p className="mt-1 text-sm text-white/45">As notas e demais dados não serão usados. Se um filme aparecer mais de uma vez, será mantida a data mais recente.</p><button type="button" disabled={busy} onClick={() => void importRows()} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E8B84E] px-4 text-sm font-semibold text-[#171512] disabled:opacity-50 sm:w-auto">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileUp size={16} />} {busy ? "Importando..." : "Importar filmes e datas"}</button></div> : null}
      {summary ? <div className="rounded-xl border border-white/10 p-4 text-sm"><p>{summary.imported} importados · {summary.skipped} já existentes</p>{summary.unmatched.length ? <p className="mt-2 text-white/50">Não encontrados: {summary.unmatched.slice(0, 10).join(", ")}{summary.unmatched.length > 10 ? ` e mais ${summary.unmatched.length - 10}` : ""}</p> : null}</div> : null}
    </section>
  );
}
