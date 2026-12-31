/**
 * FeFlix — Orquestração principal
 * Mantém o comportamento original da interface (navegação lateral,
 * busca inline, carrosséis, diálogo) e acopla as integrações reais
 * com TMDB (catálogo) e BingeAPI (player), via js/api.js, js/movies.js,
 * js/series.js, js/player.js, js/search.js e js/render.js.
 */
(() => {
  const root = document.querySelector(".feflix");
  const dialog = document.querySelector("#content-dialog");
  const detailView = document.querySelector("#detail-view");
  const detailContent = document.querySelector("#detail-content");
  const playerView = document.querySelector("#player-view");
  const playerContent = document.querySelector("#player-content");

  const featureCopy = "Biel, um jovem operador de telemarketing, se envolve em um esquema de golpes digitais com seu primo e acaba entrando na Tropa dos 7.";
  let raulsSeriesId = null;

  // ---------- Navegação básica (preservada do projeto original) ----------
  function setupNav(container, openDialog) {
    const cleanups = [];
    const searchInput = container.querySelector("#movie-search");
    const searchGrid = container.querySelector("#search-results-grid");
    const searchStatus = container.querySelector(".search-status");

    const goTo = (id) =>
      container.querySelector(`#${id}`)?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      });

    const onSearchInput = () => {
      window.FeflixSearch.runSearch(searchInput?.value ?? "", searchGrid, searchStatus);
    };

    const onClick = (event) => {
      const btn = event.target instanceof Element ? event.target.closest("button") : null;
      if (!btn || !container.contains(btn)) return;

      if (btn.dataset.go) {
        closeDetail();
        closePlayer();
        goTo(btn.dataset.go);
        container.querySelectorAll(".nav-item").forEach((item) => {
          item.classList.toggle("active", item === btn);
          item.removeAttribute("aria-current");
        });
        btn.setAttribute("aria-current", "location");
      }

      if (btn.hasAttribute("data-search")) {
        container.querySelector(".search-panel")?.classList.add("is-open");
        goTo("busca");
        searchInput?.focus({ preventScroll: true });
      }

      if (btn.hasAttribute("data-clear")) {
        if (searchInput) searchInput.value = "";
        onSearchInput();
        searchInput?.focus();
      }

      if (btn.hasAttribute("data-close-search")) {
        if (searchInput) searchInput.value = "";
        onSearchInput();
        container.querySelector(".search-panel")?.classList.remove("is-open");
        container.querySelector("[data-search]")?.focus({ preventScroll: true });
      }

      if (btn.dataset.featureWatch || btn.dataset.featureInfo) {
        if (raulsSeriesId) openDetail("tv", raulsSeriesId);
        else openDialogHandler("info");
      }

      if (btn.dataset.dialog) openDialog(btn.dataset.dialog);

      if (btn.dataset.open) {
        openDetail(btn.dataset.open, Number(btn.dataset.id));
      }

      if (btn.dataset.scroll) {
        const track = btn.closest(".content-row")?.querySelector(".card-track");
        track?.scrollBy({
          left: Number(btn.dataset.scroll) * track.clientWidth * 0.85,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
      }
    };

    container.addEventListener("click", onClick);
    searchInput?.addEventListener("input", onSearchInput);

    container.querySelectorAll(".content-row").forEach((row) => {
      const track = row.querySelector(".card-track");
      if (!track) return;
      const updateArrows = () => {
        const prev = row.querySelector('[data-scroll="-1"]');
        const next = row.querySelector('[data-scroll="1"]');
        if (prev) prev.disabled = track.scrollLeft < 4;
        if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      };
      const observer = new ResizeObserver(updateArrows);
      observer.observe(track);
      track.addEventListener("scroll", updateArrows, { passive: true });
      updateArrows();
      cleanups.push(() => {
        observer.disconnect();
        track.removeEventListener("scroll", updateArrows);
      });
    });

    container.dataset.ready = "true";
    return () => {
      container.removeEventListener("click", onClick);
      searchInput?.removeEventListener("input", onSearchInput);
      cleanups.forEach((fn) => fn());
    };
  }

  // ---------- Página de detalhes (filme ou série) ----------
  function openDetail(mediaType, id) {
    if (!detailView || !detailContent) return;
    closePlayer();
    detailView.hidden = false;
    document.body.classList.add("overlay-open");
    window.scrollTo({ top: 0, behavior: "instant" });

    if (mediaType === "movie") {
      window.FeflixMovies.renderMovieDetails(detailContent, id, {
        onWatch: (movieId) => openPlayer("movie", movieId),
      });
    } else if (mediaType === "tv") {
      window.FeflixSeries.renderTvDetails(detailContent, id, {
        onPlayEpisode: (tvId, season, episode) => openPlayer("tv", tvId, season, episode),
      });
    }
  }

  function closeDetail() {
    if (!detailView) return;
    detailView.hidden = true;
    detailContent.innerHTML = "";
    document.body.classList.remove("overlay-open");
  }

  // ---------- Player ----------
  function openPlayer(mediaType, id, season, episode) {
    if (!playerView || !playerContent) return;
    playerView.hidden = false;

    const url =
      mediaType === "movie"
        ? window.FeflixPlayer.movieEmbedUrl(id)
        : window.FeflixPlayer.tvEmbedUrl(id, season, episode);

    window.FeflixPlayer.renderPlayer(playerContent, url, {
      onBack: closePlayer,
    });
  }

  function closePlayer() {
    if (!playerView) return;
    playerView.hidden = true;
    playerContent.innerHTML = "";
  }

  // ---------- Diálogo de destaque (preservado) ----------
  function openDialogHandler(type) {
    const titleEl = dialog.querySelector("#dialog-title");
    const copyEl = dialog.querySelector("#dialog-copy");
    const noteEl = dialog.querySelector("#dialog-note");
    if (titleEl) titleEl.textContent = type === "watch" ? "Destaque da FeFlix" : "Destaque da FeFlix";
    if (copyEl) copyEl.textContent = featureCopy;
    if (noteEl) noteEl.hidden = true;
    dialog.showModal();
  }

  // ---------- Carregamento inicial do catálogo via TMDB ----------
  async function loadHome() {
    const trendingTrack = document.querySelector("#em-alta .card-track");
    const popularMoviesTrack = document.querySelector("#populares-filmes .card-track");
    const nowPlayingTrack = document.querySelector("#lancamentos .card-track");
    const topRatedTrack = document.querySelector("#mais-avaliados .card-track");
    const popularTvTrack = document.querySelector("#populares-series .card-track");
    const trendingTvTrack = document.querySelector("#series-em-alta .card-track");
    const allGrid = document.querySelector(".movie-grid");

    const featureTitle = document.querySelector(".feature-title");
    const featureDescription = document.querySelector(".feature-description");
    const featureRank = document.querySelector(".feature-rank span:last-child");

    const jobs = [
      (async () => {
        try {
          const data = await window.FeflixAPI.searchMulti("RAULS", 1);
          const result = (data.results || []).find(item =>
            item.media_type === "tv" && String(item.name || "").toLowerCase() === "rauls"
          ) || (data.results || []).find(item => item.media_type === "tv" && /raul/i.test(item.name || ""));
          if (result) {
            raulsSeriesId = result.id;
            if (featureTitle) featureTitle.textContent = result.name || "RAULS";
            if (featureDescription) featureDescription.textContent = result.overview || featureCopy;
            if (featureRank) featureRank.textContent = "#1 em séries hoje";
          }
        } catch (error) {
          console.warn("[FeFlix] Não foi possível localizar RAULS na TMDB.", error);
        }
      })(),
      window.FeflixMovies.loadTrending(trendingTrack),
      window.FeflixMovies.loadPopular(popularMoviesTrack),
      window.FeflixMovies.loadNowPlaying(nowPlayingTrack),
      window.FeflixMovies.loadTopRated(topRatedTrack),
      window.FeflixSeries.loadPopular(popularTvTrack),
      window.FeflixSeries.loadTrending(trendingTvTrack),
    ];

    await Promise.allSettled(jobs);

    // Seção "Todos" = combina populares de filmes e séries já carregados
    if (allGrid) {
      try {
        const [moviesData, tvData] = await Promise.all([
          window.FeflixAPI.getPopularMovies(1),
          window.FeflixAPI.getPopularTv(1),
        ]);
        const combined = [
          ...(moviesData.results || []).map((m) => ({ ...m, media_type: "movie" })),
          ...(tvData.results || []).map((t) => ({ ...t, media_type: "tv" })),
        ];
        window.FeflixRender.renderGrid(allGrid, combined);
      } catch (err) {
        window.FeflixRender.renderRowError(allGrid, window.FeflixRender.friendlyErrorMessage(err));
      }
    }
  }

  // ---------- Inicialização ----------
  if (root && dialog) {
    setupNav(root, openDialogHandler);
    dialog.querySelector("button")?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          dialog.close();
        }
      }
    });

    document.querySelector("#detail-close")?.addEventListener("click", closeDetail);

    loadHome();

    if (!window.FEFLIX_CONFIG.TMDB_API_KEY) {
      console.warn(
        "[FeFlix] Nenhuma chave da TMDB configurada. Edite js/config.js e preencha TMDB_API_KEY."
      );
    }
  }
})();
