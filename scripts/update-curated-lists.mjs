import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { CURATED_MOVIE_LISTS } from "../src/lib/movie-lists.ts";

async function loadEnvFile(fileName) {
  try {
    const content = await readFile(path.join(process.cwd(), fileName), "utf8");
    for (const line of content.split(/\r?\n/)) {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match || process.env[match[1]]) continue;
      process.env[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2");
    }
  } catch {
    // The command can also use environment variables already loaded by the shell.
  }
}

async function fetchPage(definition, page, apiKey, bearerToken) {
  const endpoint = definition.kind === "top-rated" ? "/movie/top_rated" : "/discover/movie";
  const url = new URL(`https://api.themoviedb.org/3${endpoint}`);
  url.searchParams.set("language", "pt-BR");
  url.searchParams.set("page", String(page));
  url.searchParams.set("include_adult", "false");
  if (apiKey) url.searchParams.set("api_key", apiKey);
  if (definition.kind !== "top-rated") {
    if (definition.genreIds.length) url.searchParams.set("with_genres", definition.genreIds.join("|"));
    if (definition.country) url.searchParams.set("with_origin_country", definition.country);
    url.searchParams.set("vote_count.gte", String(definition.minVotes));
    url.searchParams.set("sort_by", "vote_average.desc");
  }

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(url, {
      headers: bearerToken ? { accept: "application/json", Authorization: `Bearer ${bearerToken}` } : { accept: "application/json" },
    });
    if (response.status === 429 && attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
      continue;
    }
    if (!response.ok) throw new Error(`TMDB retornou HTTP ${response.status} ao atualizar ${definition.slug}.`);
    return response.json();
  }
  throw new Error(`Não foi possível atualizar a lista ${definition.slug}.`);
}

function normalizeMovie(movie) {
  return {
    id: movie.id,
    title: movie.title?.trim() || movie.original_title?.trim() || "Sem título",
    posterPath: movie.poster_path,
    backdropPath: movie.backdrop_path,
    releaseYear: movie.release_date ? Number(movie.release_date.slice(0, 4)) || null : null,
    rating: typeof movie.vote_average === "number" ? Number(movie.vote_average.toFixed(1)) : null,
  };
}

async function main() {
  await loadEnvFile(".env.local");
  await loadEnvFile(".env");
  const apiKey = process.env.TMDB_API_KEY?.trim() ?? "";
  const bearerToken = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  if (!apiKey && !bearerToken) throw new Error("Defina TMDB_API_KEY ou TMDB_READ_ACCESS_TOKEN no .env.");

  const lists = {};
  for (const definition of CURATED_MOVIE_LISTS) {
    const movies = new Map();
    for (let page = 1; page <= definition.pages; page += 1) {
      const response = await fetchPage(definition, page, apiKey, bearerToken);
      for (const movie of response.results ?? []) movies.set(movie.id, normalizeMovie(movie));
      if (response.total_pages && page >= response.total_pages) break;
    }
    lists[definition.slug] = [...movies.values()].slice(0, definition.limit);
    console.log(`${definition.title.pt}: ${lists[definition.slug].length} filmes`);
  }

  const output = { updatedAt: new Date().toISOString(), source: "The Movie Database (TMDB)", lists };
  const filePath = path.join(process.cwd(), "src", "data", "curated-movie-lists.json");
  await writeFile(filePath, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  console.log("Catálogo atualizado em src/data/curated-movie-lists.json");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Falha ao atualizar as listas.");
  process.exitCode = 1;
});
