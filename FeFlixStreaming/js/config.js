/**
 * FeFlix — Configuração central
 * ------------------------------------------------------------------
 * COLOQUE SUA CHAVE DA TMDB AQUI ABAIXO.
 *
 * Como obter: crie uma conta em https://www.themoviedb.org,
 * vá em Configurações > API e gere uma "API Read Access Token" (v4)
 * ou uma "API Key" (v3). Este projeto usa o padrão v3 (api_key=).
 *
 * ATENÇÃO DE SEGURANÇA:
 * Este projeto não tem backend/servidor — é 100% frontend (HTML/CSS/JS).
 * Isso significa que QUALQUER chave colocada aqui fica visível no
 * código-fonte que roda no navegador do usuário (basta "ver código-fonte").
 * Para um ambiente de produção real, o ideal é ter um pequeno backend
 * (ou uma função serverless) que guarde a chave em segredo e repasse
 * as requisições à TMDB. Veja o README.md para mais detalhes.
 * ------------------------------------------------------------------
 */
window.FEFLIX_CONFIG = {
  // Cole sua chave da TMDB (v3 auth) entre as aspas abaixo:
  TMDB_API_KEY: "",

  TMDB_BASE_URL: "https://api.themoviedb.org/3",
  TMDB_IMAGE_BASE: "https://image.tmdb.org/t/p/",
  TMDB_LANGUAGE: "pt-BR",

  // BingeAPI — player de reprodução
  BINGE_BASE_URL: "https://bingeapi.st",
  BINGE_PLAYER_PARAMS: "color=F20819&autoplay=0&sub_lang=pob&sub_os=1",

  // Tempo de cache em memória/localStorage para respostas da TMDB (ms)
  CACHE_TTL: 1000 * 60 * 10, // 10 minutos
};
