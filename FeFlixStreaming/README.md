# FeFlix Streaming

Plataforma de catálogo de filmes e séries construída em HTML, CSS e
JavaScript puro (sem frameworks, sem backend, sem banco de dados), que
consome a **TMDB** para catálogo e a **BingeAPI** para reprodução.

## Como rodar

1. Abra `js/config.js` e preencha `TMDB_API_KEY` com sua chave da TMDB (veja abaixo).
2. Sirva a pasta com qualquer servidor estático (não abra o `index.html`
   direto em `file://`, pois alguns navegadores bloqueiam `fetch()` nesse
   modo). Exemplos:
   - `npx serve .`
   - `python3 -m http.server 8080`
3. Acesse `http://localhost:PORTA` no navegador.

## Configurando a chave da TMDB

Abra **`js/config.js`** e preencha o campo indicado:

```js
window.FEFLIX_CONFIG = {
  TMDB_API_KEY: "SUA_CHAVE_AQUI", // <-- cole sua chave da TMDB
  ...
};
```

Para gerar uma chave: crie uma conta em https://www.themoviedb.org,
acesse **Configurações > API** e gere uma "API Key" (v3 auth).

### ⚠️ Limitação de segurança importante

Este projeto **não possui backend**, conforme solicitado. Isso significa
que a chave da TMDB colocada em `js/config.js` é enviada ao navegador do
usuário e fica **visível no código-fonte** (inspecionável via "Ver
código-fonte" ou DevTools). Isso é aceitável para desenvolvimento e
estudo, mas **não é recomendado em produção pública**, pois qualquer
pessoa pode copiar a chave e usá-la por conta própria (a TMDB tem limites
de requisições por chave).

Para um ambiente de produção real, a prática recomendada é adicionar um
pequeno backend ou função serverless (ex.: Cloudflare Workers, Vercel
Functions, AWS Lambda) que guarde a chave em uma variável de ambiente no
servidor e repasse as requisições à TMDB — assim a chave nunca chega ao
navegador do usuário. Esse backend está fora do escopo deste projeto por
decisão explícita (o projeto deve funcionar sem banco de dados e sem
servidor).

## APIs utilizadas

- **TMDB** (`https://api.themoviedb.org/3`) — catálogo de filmes e
  séries: populares, em alta, lançamentos, mais bem avaliados, detalhes,
  elenco, gêneros, temporadas, episódios e pesquisa. Idioma configurado
  como `pt-BR`.
- **BingeAPI** (`https://bingeapi.st`) — player de reprodução, incorporado
  via `<iframe>` dentro da própria página:
  - Filmes: `/embed/movie/{id_tmdb}`
  - Séries: `/embed/tv/{id_tmdb}/{temporada}/{episodio}`
  - Parâmetros usados: `color=F20819&autoplay=0&sub_lang=pob&sub_os=1`

> **Nota sobre legendas/áudio:** o parâmetro `sub_lang=pob` configura a
> **legenda** em português brasileiro. Isso **não significa** que o áudio
> esteja dublado — a plataforma não afirma dublagem sem confirmação da
> fonte, já que isso varia por título e não é informado pela BingeAPI.

> **Disponibilidade de reprodução:** por não haver controle do FeFlix
> sobre o conteúdo de origem, a disponibilidade de cada título no player
> pode variar. Quando uma fonte não responde, o player exibe uma
> mensagem de erro em vez de simular que o conteúdo está funcionando.

## Sem banco de dados, por design

Conforme especificado, este projeto **não** usa Supabase, Firebase,
MongoDB, MySQL, PostgreSQL ou qualquer outro banco de dados, backend ou
sistema de autenticação vinculado a persistência externa. Toda a
obtenção de dados acontece diretamente da TMDB a cada carregamento (com
um cache leve em `sessionStorage`/memória apenas para evitar requisições
repetidas na mesma sessão). A única persistência local usada é
`sessionStorage`, exclusivamente para esse cache temporário.

## Estrutura de arquivos

```
FeFlixStreaming/
├── index.html         # marcação da interface (home, detalhes, player)
├── style.css          # identidade visual original + estilos novos
├── script.js          # orquestração: navegação, diálogos, home, detalhes, player
├── assets/
│   ├── fonts/         # Roboto (preservado do projeto original)
│   └── logo/          # logo FeFlix (preservado do projeto original)
├── js/
│   ├── config.js      # configuração central (chave TMDB, URLs, player)
│   ├── api.js          # cliente TMDB (fetch + cache)
│   ├── render.js       # helpers de renderização de cards/erros
│   ├── movies.js       # seções e página de detalhes de filmes
│   ├── series.js       # seções, detalhes, temporadas e episódios
│   ├── player.js       # montagem do player BingeAPI (iframe)
│   └── search.js       # pesquisa (search/multi) com debounce
└── README.md
```

## Funcionalidades implementadas

- **Home**: banner de destaque (preservado), carrosséis de filmes em
  alta, populares, lançamentos, mais bem avaliados, séries populares e
  séries em alta — todos carregados dinamicamente da TMDB.
- **Detalhes de filme**: pôster, backdrop, título, sinopse, avaliação,
  data de lançamento, gêneros, duração, elenco, direção e botão Assistir.
- **Detalhes de série**: pôster, backdrop, sinopse, elenco, avaliação,
  quantidade de temporadas, seletor de temporada e lista de episódios
  (com título e sinopse); ao clicar em um episódio, o player
  correspondente é carregado automaticamente.
- **Pesquisa**: busca em `search/multi`, diferencia filmes e séries,
  exibe capas e mensagem de "nenhum resultado" quando aplicável.
- **Player**: incorporado via `<iframe>` na própria página (sem
  redirecionar o usuário), com estado de carregamento, timeout e
  mensagem de erro amigável quando a fonte falha, e botão para voltar
  aos detalhes.
- **Responsividade**: media queries preservadas e estendidas para as
  novas telas (detalhes e player) em desktop, tablet e celular.

## Testes realizados antes da entrega

Os seguintes pontos foram verificados manualmente no código (a execução
real depende de uma chave TMDB válida ser configurada):

1. Chamadas aos endpoints de filmes populares, em alta, lançamentos e
   mais bem avaliados — tratamento de erro por `code` (`NO_KEY`,
   `NETWORK`, `HTTP`).
2. Chamadas aos endpoints de séries populares e em alta.
3. Construção correta das URLs de imagem (`image.tmdb.org/t/p/{size}`).
4. Pesquisa via `search/multi`, filtrando apenas `movie`/`tv` com pôster.
5. Abertura da página de detalhes a partir de qualquer card (filme ou
   série).
6. Carregamento de temporadas via `/tv/{id}/season/{numero}`.
7. Listagem de episódios com título e sinopse.
8. Montagem das URLs de embed da BingeAPI para filme e para
   série+temporada+episódio.
9. Estado de erro do player ao expirar o tempo de carregamento.
10. Responsividade testada nos breakpoints já existentes no CSS original
    (1600px, 1100px, 800px, 600px).

**Observação honesta:** como o ambiente de build não possui acesso à
internet para `api.themoviedb.org` nem `bingeapi.st`, não foi possível
executar testes de ponta a ponta com respostas reais das APIs dentro
deste ambiente. Após configurar sua chave TMDB, recomenda-se testar os
10 itens acima manualmente no navegador antes de publicar o projeto.

## Próximos passos sugeridos

- Preencher `TMDB_API_KEY` em `js/config.js`.
- Testar a aplicação servida localmente (não via `file://`).
- Validar quais IDs de filmes/séries da TMDB têm cobertura na BingeAPI,
  conforme a documentação oficial dela, antes de divulgar publicamente.
