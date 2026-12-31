/**
 * FeFlix — Cliente da API TMDB
 * Todas as chamadas à TMDB passam por aqui. Sem backend, sem banco de
 * dados: apenas fetch() direto para api.themoviedb.org, com um cache
 * simples em memória (e sessionStorage) para evitar requisições repetidas.
 */
(() => {
  const CFG = window.FEFLIX_CONFIG;
  const memCache = new Map();

  function cacheKey(path, params) {
    return path + "?" + new URLSearchParams(params).toString();
  }

  function readCache(key) {
    const hit = memCache.get(key);
    if (hit && Date.now() - hit.t < CFG.CACHE_TTL) return hit.data;
    try {
      const raw = sessionStorage.getItem("feflix_cache_" + key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.t < CFG.CACHE_TTL) return parsed.data;
    } catch (_) {
      /* sessionStorage indisponível ou corrompido: ignora cache */
    }
    return null;
  }

  function writeCache(key, data) {
    const entry = { t: Date.now(), data };
    memCache.set(key, entry);
    try {
      sessionStorage.setItem("feflix_cache_" + key, JSON.stringify(entry));
    } catch (_) {
      /* quota cheia — segue só com cache em memória */
    }
  }

  /**
   * Faz uma requisição GET à TMDB.
   * @param {string} path - ex: "/movie/popular"
   * @param {Object} params - query params extras
   * @returns {Promise<Object>} corpo JSON da resposta
   */
  async function tmdbGet(path, params = {}) {
    if (!CFG.TMDB_API_KEY) {
      const err = new Error("TMDB_API_KEY_MISSING");
      err.code = "NO_KEY";
      throw err;
    }

    const allParams = {
      api_key: CFG.TMDB_API_KEY,
      language: CFG.TMDB_LANGUAGE,
      ...params,
    };

    const key = cacheKey(path, allParams);
    const cached = readCache(key);
    if (cached) return cached;

    const url = `${CFG.TMDB_BASE_URL}${path}?${new URLSearchParams(allParams).toString()}`;

    let response;
    try {
      response = await fetch(url);
    } catch (networkErr) {
      const err = new Error("TMDB_NETWORK_ERROR");
      err.code = "NETWORK";
      err.cause = networkErr;
      throw err;
    }

    if (!response.ok) {
      let detail = null;
      try {
        detail = await response.json();
      } catch (_) {
        /* corpo não é JSON válido */
      }
      const err = new Error(`TMDB_HTTP_${response.status}`);
      err.code = "HTTP";
      err.status = response.status;
      err.detail = detail;
      throw err;
    }

    const data = await response.json();
    writeCache(key, data);
    return data;
  }

  function imageUrl(path, size = "w500") {
    if (!path) return null;
    return `${CFG.TMDB_IMAGE_BASE}${size}${path}`;
  }

  window.FeflixAPI = {
    tmdbGet,
    imageUrl,

    // Catálogo — filmes
    getPopularMovies: (page = 1) => tmdbGet("/movie/popular", { page }),
    getTrendingMovies: (window_ = "week") => tmdbGet(`/trending/movie/${window_}`),
    getNowPlayingMovies: (page = 1) => tmdbGet("/movie/now_playing", { page }),
    getTopRatedMovies: (page = 1) => tmdbGet("/movie/top_rated", { page }),
    getMovieDetails: (id) =>
      tmdbGet(`/movie/${id}`, { append_to_response: "credits,videos" }),

    // Catálogo — séries
    getPopularTv: (page = 1) => tmdbGet("/tv/popular", { page }),
    getTrendingTv: (window_ = "week") => tmdbGet(`/trending/tv/${window_}`),
    getTopRatedTv: (page = 1) => tmdbGet("/tv/top_rated", { page }),
    getTvDetails: (id) =>
      tmdbGet(`/tv/${id}`, { append_to_response: "credits,videos" }),
    getTvSeason: (id, seasonNumber) =>
      tmdbGet(`/tv/${id}/season/${seasonNumber}`),

    // Gêneros
    getMovieGenres: () => tmdbGet("/genre/movie/list"),
    getTvGenres: () => tmdbGet("/genre/tv/list"),

    // Pesquisa
    searchMulti: (query, page = 1) =>
      tmdbGet("/search/multi", { query, page, include_adult: false }),
  };
})();
