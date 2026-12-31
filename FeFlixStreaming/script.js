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
  let moviesPage = 0;
  let seriesPage = 0;
  let activeView = "home";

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

      if (btn.dataset.view) {
        showView(btn.dataset.view);
      }

      if (btn.dataset.go) {
        if (btn.dataset.go === "inicio") showView("home");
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
        showView("search");
        container.querySelector(".search-panel")?.classList.add("is-open");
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
        showView("home");
        container.querySelector("[data-search]")?.focus({ preventScroll: true });
      }

      // Os atributos data-feature-* são vazios por natureza; use
      // hasAttribute para detectar os botões corretamente.
      if (btn.hasAttribute("data-feature-watch")) {
        if (raulsSeriesId) openPlayer("tv", raulsSeriesId, 1, 1);
        else findRaulsAndPlay(false);
      }
      if (btn.hasAttribute("data-feature-info")) {
        if (raulsSeriesId) openDetail("tv", raulsSeriesId);
        else findRaulsAndPlay(true);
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

  function showView(view) {
    activeView = view;
    const sections = Array.from(containerSections());
    sections.forEach((section) => { section.hidden = true; });
    if (view === "home") {
      sections.filter((section) => section.id !== "movies-page" && section.id !== "series-page")
        .forEach((section) => { section.hidden = false; });
      document.querySelector(".search-panel")?.classList.remove("is-open");
    } else if (view === "search") {
      const search = document.querySelector(".search-panel");
      if (search) { search.hidden = false; search.classList.add("is-open"); }
    } else if (view === "movies") {
      document.querySelector("#movies-page").hidden = false;
      loadListing("movie", 1);
    } else if (view === "series") {
      document.querySelector("#series-page").hidden = false;
      loadListing("tv", 1);
    }
    root.querySelectorAll(".nav-item").forEach((item) => {
      const selected = item.dataset.view === view || (view === "home" && item.dataset.go === "inicio") || (view === "search" && item.hasAttribute("data-search"));
      item.classList.toggle("active", selected);
      if (selected) item.setAttribute("aria-current", "page"); else item.removeAttribute("aria-current");
    });
    window.scrollTo({top:0,behavior:"instant"});
  }

  function containerSections() {
    return document.querySelectorAll("main > section");
  }

  async function loadListing(type, page) {
    const grid = document.querySelector(type === "movie" ? "#movies-page-grid" : "#series-page-grid");
    const button = document.querySelector(type === "movie" ? "#movies-more" : "#series-more");
    if (!grid || !button) return;
    if (page === 1) grid.innerHTML = '<p class="row-loading">Carregando…</p>';
    button.disabled = true;
    try {
      const [data, brazilian] = await Promise.all([
        type === "movie" ? window.FeflixAPI.getPopularMovies(page) : window.FeflixAPI.getPopularTv(page),
        type === "movie" ? window.FeflixAPI.getBrazilianMovies(page).catch(() => ({ results: [] })) : window.FeflixAPI.getBrazilianTv(page).catch(() => ({ results: [] })),
      ]);
      const seen = new Set();
      const items = [...(brazilian.results || []), ...(data.results || [])]
        .filter(item => item.poster_path && !seen.has(item.id) && seen.add(item.id))
        .map(item => ({ ...item, media_type:type }));
      if (page === 1) window.FeflixRender.renderGrid(grid, items);
      else grid.insertAdjacentHTML("beforeend", items.filter(item => item.poster_path).map(item => window.FeflixRender.posterCardHTML(item,type)).join(""));
      if (type === "movie") moviesPage = page; else seriesPage = page;
      button.hidden = page >= (data.total_pages || page);
      button.disabled = false;
    } catch (error) {
      if (page === 1) window.FeflixRender.renderRowError(grid, window.FeflixRender.friendlyErrorMessage(error));
      button.disabled = false;
    }
  }

  async function findRaulsAndPlay(openDetails = false) {
    try {
      const data = await window.FeflixAPI.searchMulti("RAULS", 1);
      const result = (data.results || []).find(item => item.media_type === "tv" && /raul/i.test(item.name || ""));
      if (!result) { openDialogHandler("info"); return; }
      raulsSeriesId = result.id;
      if (openDetails) openDetail("tv", raulsSeriesId);
      else openPlayer("tv", raulsSeriesId, 1, 1);
    } catch (_) {
      openDialogHandler("info");
    }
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
        const [moviesData, tvData, brazilianMovies, brazilianTv] = await Promise.all([
          window.FeflixAPI.getPopularMovies(1), window.FeflixAPI.getPopularTv(1),
          window.FeflixAPI.getBrazilianMovies(1).catch(() => ({ results: [] })),
          window.FeflixAPI.getBrazilianTv(1).catch(() => ({ results: [] })),
        ]);
        const seen = new Set();
        const combined = [
          ...(brazilianMovies.results || []).map(m => ({ ...m, media_type: "movie" })),
          ...(brazilianTv.results || []).map(t => ({ ...t, media_type: "tv" })),
          ...(moviesData.results || []).map(m => ({ ...m, media_type: "movie" })),
          ...(tvData.results || []).map(t => ({ ...t, media_type: "tv" })),
        ].filter(item => item.poster_path && !seen.has(item.media_type + item.id) && seen.add(item.media_type + item.id));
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
    document.querySelector("#movies-more")?.addEventListener("click", () => loadListing("movie", moviesPage + 1));
    document.querySelector("#series-more")?.addEventListener("click", () => loadListing("tv", seriesPage + 1));

    loadHome();

    if (!window.FEFLIX_CONFIG.TMDB_API_KEY) {
      console.warn(
        "[FeFlix] Nenhuma chave da TMDB configurada. Edite js/config.js e preencha TMDB_API_KEY."
      );
    }
  }
})();
