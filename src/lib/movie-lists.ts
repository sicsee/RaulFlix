export const CURATED_MOVIE_LISTS = [
  { slug: "top-rated", kind: "top-rated", genreIds: [], country: null, pages: 8, limit: 150, minVotes: 0, title: { pt: "Os 150 mais bem avaliados", en: "The 150 highest rated" }, description: { pt: "Uma maratona pelos filmes mais bem avaliados pelo público.", en: "A marathon through the audience's highest-rated films." } },
  { slug: "romance", kind: "genre", genreIds: [10749], country: null, pages: 2, limit: 40, minVotes: 100, title: { pt: "Romances para guardar", en: "Romances to remember" }, description: { pt: "Histórias de amor, encontros e despedidas.", en: "Love stories, meet-cutes, and goodbyes." } },
  { slug: "science-fiction", kind: "genre", genreIds: [878], country: null, pages: 2, limit: 40, minVotes: 100, title: { pt: "Viagens para outros mundos", en: "Journeys to other worlds" }, description: { pt: "Ideias grandes, futuros estranhos e outros mundos.", en: "Big ideas, strange futures, and other worlds." } },
  { slug: "animation", kind: "genre", genreIds: [16], country: null, pages: 2, limit: 40, minVotes: 100, title: { pt: "Animações inesquecíveis", en: "Unforgettable animation" }, description: { pt: "Filmes de animação para qualquer idade.", en: "Animated films for every age." } },
  { slug: "drama", kind: "genre", genreIds: [18], country: null, pages: 2, limit: 40, minVotes: 100, title: { pt: "Dramas que ficam", en: "Stories that stay" }, description: { pt: "Personagens e histórias que continuam com você.", en: "Characters and stories that stay with you." } },
  { slug: "comedy", kind: "genre", genreIds: [35], country: null, pages: 2, limit: 40, minVotes: 100, title: { pt: "Para rir juntos", en: "For a laugh together" }, description: { pt: "Comédias para deixar a noite mais leve.", en: "Comedies for a lighter movie night." } },
  { slug: "mystery-thriller", kind: "genre", genreIds: [9648, 53], country: null, pages: 2, limit: 40, minVotes: 100, title: { pt: "Mistérios e reviravoltas", en: "Mysteries and twists" }, description: { pt: "Investigações, segredos e finais para conversar depois.", en: "Investigations, secrets, and endings to discuss after." } },
  { slug: "horror", kind: "genre", genreIds: [27], country: null, pages: 2, limit: 40, minVotes: 80, title: { pt: "Noites de arrepiar", en: "Fright night" }, description: { pt: "Terror para quem gosta de dormir com a luz acesa.", en: "Horror for anyone who likes sleeping with the lights on." } },
  { slug: "adventure-fantasy", kind: "genre", genreIds: [12, 14], country: null, pages: 2, limit: 40, minVotes: 80, title: { pt: "Aventura e fantasia", en: "Adventure and fantasy" }, description: { pt: "Jornadas improváveis e mundos cheios de imaginação.", en: "Unlikely journeys and imaginative worlds." } },
  { slug: "brazilian-cinema", kind: "country", genreIds: [], country: "BR", pages: 2, limit: 40, minVotes: 15, title: { pt: "Cinema brasileiro", en: "Brazilian cinema" }, description: { pt: "Histórias e vozes do cinema feito no Brasil.", en: "Stories and voices from Brazilian cinema." } },
] as const;

export type CuratedMovieListSlug = (typeof CURATED_MOVIE_LISTS)[number]["slug"];

export type CuratedMovie = {
  id: number;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseYear: number | null;
  rating: number | null;
};

export function getCuratedListDefinition(slug: string) {
  return CURATED_MOVIE_LISTS.find((list) => list.slug === slug) ?? null;
}
