# Atualizar as listas de filmes

O catálogo fica em `src/data/curated-movie-lists.json`, então as páginas não precisam consultar o TMDB para montar cada lista. Para atualizar as posições e os títulos, rode semanalmente:

```powershell
npm run lists:update
```

O comando usa `TMDB_API_KEY` ou `TMDB_READ_ACCESS_TOKEN` do ambiente ou de `.env`, atualiza o Top 150 e as nove listas temáticas e grava o resultado no JSON local. Revise a alteração gerada e inclua o JSON no commit para que a Vercel publique o catálogo atualizado.

O Top 150 segue a classificação de filmes mais bem avaliados do TMDB, com os filtros de votos mantidos pelo próprio serviço. É uma lista inspirada no formato do [Top 500 oficial do Letterboxd](https://letterboxd.com/official/list/letterboxds-top-500-films/), que ordena filmes pela nota média dos membros do Letterboxd; os dados e a classificação RaulFlix vêm do TMDB.
