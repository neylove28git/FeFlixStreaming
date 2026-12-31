/** FeFlix — configuração central. A chave TMDB existe apenas na Vercel. */
window.FEFLIX_CONFIG = {
  TMDB_PROXY_URL: "/api/tmdb",
  TMDB_IMAGE_BASE: "https://image.tmdb.org/t/p/",
  TMDB_LANGUAGE: "pt-BR",
  BINGE_BASE_URL: "https://bingeapi.st",
  BINGE_PLAYER_PARAMS: "color=F20819&autoplay=0&sub_lang=pob&sub_os=1",
  CACHE_TTL: 1000 * 60 * 10,
};
