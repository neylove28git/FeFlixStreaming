/** FeFlix — cliente TMDB através do proxy serverless da Vercel. */
(() => {
  const CFG = window.FEFLIX_CONFIG;
  const cache = new Map();
  async function tmdbGet(path, params = {}) {
    const cleanPath = String(path).replace(/^\/+/, "");
    if (!cleanPath || cleanPath.split("/").some(part => !part || part === ".." || part === ".")) throw new Error("TMDB_INVALID_PATH");
    const allParams = { language: CFG.TMDB_LANGUAGE, ...params };
    const key = cleanPath + "?" + new URLSearchParams(allParams).toString();
    const hit = cache.get(key);
    if (hit && Date.now() - hit.time < CFG.CACHE_TTL) return hit.data;
    let response;
    try { response = await fetch(CFG.TMDB_PROXY_URL + "/" + cleanPath + "?" + new URLSearchParams(allParams)); }
    catch (cause) { const err = new Error("TMDB_NETWORK_ERROR"); err.code = "NETWORK"; err.cause = cause; throw err; }
    if (!response.ok) { let detail = null; try { detail = await response.json(); } catch (_) {} const err = new Error("TMDB_HTTP_" + response.status); err.code = "HTTP"; err.status = response.status; err.detail = detail; throw err; }
    const data = await response.json(); cache.set(key, { time: Date.now(), data }); return data;
  }
  const imageUrl = (path, size = "w500") => path ? CFG.TMDB_IMAGE_BASE + size + path : null;
  window.FeflixAPI = {
    tmdbGet, imageUrl,
    getPopularMovies: (page = 1) => tmdbGet("discover/movie", { page, with_original_language: "pt", sort_by: "popularity.desc", "vote_count.gte": 50, include_adult: false }),
    getRecentMovies: (page = 1) => tmdbGet("movie/now_playing", { page, region: "BR" }),
    getHighlyRatedMovies: (page = 1) => tmdbGet("discover/movie", { page, sort_by: "vote_average.desc", "vote_count.gte": 300, "vote_average.gte": 7.5, include_adult: false }),
    
    getTrendingMovies: (period = "week") => tmdbGet("trending/movie/" + period),
    getNowPlayingMovies: (page = 1) => tmdbGet("movie/now_playing", { page }),
    getTopRatedMovies: (page = 1) => tmdbGet("movie/top_rated", { page }),
    getMovieDetails: id => tmdbGet("movie/" + id, { append_to_response: "credits,videos" }),
    getPopularTv: (page = 1) => tmdbGet("discover/tv", { page, with_original_language: "pt", sort_by: "popularity.desc", "vote_count.gte": 30, include_adult: false }),
    getRecentTv: (page = 1) => tmdbGet("tv/on_the_air", { page }),
    
    getTrendingTv: (period = "week") => tmdbGet("trending/tv/" + period),
    getTopRatedTv: (page = 1) => tmdbGet("tv/top_rated", { page }),
    getTvDetails: id => tmdbGet("tv/" + id, { append_to_response: "credits,videos" }),
    getTvSeason: (id, season) => tmdbGet("tv/" + id + "/season/" + season),
    getMovieGenres: () => tmdbGet("genre/movie/list"),
    getTvGenres: () => tmdbGet("genre/tv/list"),
    searchMulti: (query, page = 1) => tmdbGet("search/multi", { query, page, include_adult: false }),
  };
})();
