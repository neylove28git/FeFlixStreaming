/**
 * FeFlix — Player (BingeAPI)
 * Monta as URLs de incorporação do player e cuida da área de
 * reprodução dentro da própria página (sem redirecionar o usuário).
 *
 * Endpoints documentados:
 *   Filme:  https://bingeapi.st/embed/movie/{id}
 *   Série:  https://bingeapi.st/embed/tv/{id}/{temporada}/{episodio}
 * Params:   ?color=F20819&autoplay=0&sub_lang=pob&sub_os=1
 *
 * IMPORTANTE: "sub_lang=pob" é a legenda em português brasileiro,
 * NÃO indica áudio dublado. O player nunca deve afirmar "dublado"
 * sem confirmação explícita da fonte.
 */
(() => {
  const CFG = window.FEFLIX_CONFIG;

  function movieEmbedUrl(tmdbId) {
    return `${CFG.BINGE_BASE_URL}/embed/movie/${tmdbId}?${CFG.BINGE_PLAYER_PARAMS}`;
  }

  function tvEmbedUrl(tmdbId, season, episode) {
    return `${CFG.BINGE_BASE_URL}/embed/tv/${tmdbId}/${season}/${episode}?${CFG.BINGE_PLAYER_PARAMS}`;
  }

  /**
   * Renderiza o player dentro de um container (iframe), com
   * estado de carregamento e tratamento de erro caso a fonte
   * não responda ou o iframe seja bloqueado.
   */
  function renderPlayer(container, embedUrl, { onBack } = {}) {
    container.innerHTML = "";
    container.classList.add("player-wrap");

    const loading = document.createElement("div");
    loading.className = "player-status";
    loading.textContent = "Carregando reprodução…";
    container.appendChild(loading);

    const backBtn = document.createElement("button");
    backBtn.className = "player-back";
    backBtn.type = "button";
    backBtn.textContent = "← Voltar aos detalhes";
    backBtn.addEventListener("click", () => onBack && onBack());
    container.appendChild(backBtn);

    const iframe = document.createElement("iframe");
    iframe.className = "player-frame";
    iframe.src = embedUrl;
    iframe.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "no-referrer";
    iframe.loading = "eager";

    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      showError();
    }, 12000);

    iframe.addEventListener("load", () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      loading.remove();
    });

    iframe.addEventListener("error", () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      showError();
    });

    function showError() {
      iframe.remove();
      loading.textContent =
        "Não foi possível carregar esta fonte agora. A disponibilidade de reprodução pode variar de título para título — tente novamente mais tarde.";
      loading.classList.add("player-error");
    }

    container.appendChild(iframe);
  }

  window.FeflixPlayer = {
    movieEmbedUrl,
    tvEmbedUrl,
    renderPlayer,
  };
})();
