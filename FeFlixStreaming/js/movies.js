/**
 * FeFlix — Filmes
 * Carrega as seções da home relacionadas a filmes e monta a página
 * de detalhes de um filme específico.
 */
(() => {
  const api = window.FeflixAPI;
  const render = window.FeflixRender;
  let movieGenreMap = null;

  async function ensureMovieGenres() {
    if (movieGenreMap) return movieGenreMap;
    try {
      const data = await api.getMovieGenres();
      movieGenreMap = new Map((data.genres || []).map((g) => [g.id, g.name]));
    } catch (_) {
      movieGenreMap = new Map();
    }
    return movieGenreMap;
  }

  async function loadRow(trackEl, fetcher, mediaType) {
    if (!trackEl) return;
    trackEl.innerHTML = `<p class="row-loading">Carregando…</p>`;
    try {
      const data = await fetcher();
      const seen = new Set();
      const prioritized = (data.results || []).filter(item => item.poster_path && !seen.has(item.id) && seen.add(item.id)).slice(0, 20);
      render.renderRow(trackEl, prioritized, mediaType);
    } catch (err) {
      render.renderRowError(trackEl, render.friendlyErrorMessage(err));
    }
  }

  function loadPopular(trackEl) {
    return loadRow(trackEl, api.getPopularMovies, "movie");
  }
  function loadTrending(trackEl) {
    return loadRow(trackEl, () => api.getTrendingMovies("week"), "movie");
  }
  async function loadNowPlaying(trackEl) {
    if (!trackEl) return;
    trackEl.innerHTML = `<p class="row-loading">Carregando…</p>`;
    try {
      const [movies, series] = await Promise.all([api.getRecentMovies(1), api.getRecentTv(1)]);
      const combined = [
        ...(movies.results || []).map(item => ({ ...item, media_type: "movie" })),
        ...(series.results || []).map(item => ({ ...item, media_type: "tv" })),
      ].filter(item => item.poster_path)
        .sort((a, b) => String(b.release_date || b.first_air_date || "").localeCompare(String(a.release_date || a.first_air_date || "")));
      render.renderRow(trackEl, combined.slice(0, 20));
    } catch (err) {
      render.renderRowError(trackEl, render.friendlyErrorMessage(err));
    }
  }
  function loadTopRated(trackEl) {
    return loadRow(trackEl, api.getHighlyRatedMovies, "movie");
  }

  function formatRuntime(minutes) {
    if (!minutes) return "";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}min` : `${m}min`;
  }

  function formatDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("pt-BR");
  }

  async function renderMovieDetails(container, id, { onWatch }) {
    container.innerHTML = `<p class="detail-loading">Carregando detalhes…</p>`;
    await ensureMovieGenres();
    let movie;
    try {
      movie = await api.getMovieDetails(id);
    } catch (err) {
      container.innerHTML = `<p class="detail-error">${render.friendlyErrorMessage(err)}</p>`;
      return;
    }

    const backdrop = api.imageUrl(movie.backdrop_path, "w1280");
    const poster = api.imageUrl(movie.poster_path, "w342");
    const genres = (movie.genres || []).map((g) => g.name).join(", ");
    const cast = (movie.credits?.cast || [])
      .slice(0, 8)
      .map((c) => render.escapeHtml(c.name))
      .join(", ");
    const directors = (movie.credits?.crew || [])
      .filter((c) => c.job === "Director")
      .map((c) => render.escapeHtml(c.name))
      .join(", ");

    container.innerHTML = `
      <div class="detail-backdrop" style="${backdrop ? `background-image:url('${backdrop}')` : ""}">
        <div class="detail-backdrop-fade"></div>
      </div>
      <div class="detail-body">
        ${poster ? `<img class="detail-poster" src="${poster}" alt="${render.escapeHtml(movie.title)}"/>` : ""}
        <div class="detail-info">
          <h2>${render.escapeHtml(movie.title)}</h2>
          <p class="detail-meta">
            ${movie.vote_average ? `⭐ ${movie.vote_average.toFixed(1)}` : ""}
            ${movie.release_date ? ` · ${formatDate(movie.release_date)}` : ""}
            ${movie.runtime ? ` · ${formatRuntime(movie.runtime)}` : ""}
          </p>
          ${genres ? `<p class="detail-genres">${render.escapeHtml(genres)}</p>` : ""}
          <p class="detail-overview">${render.escapeHtml(movie.overview || "Sinopse não disponível.")}</p>
          ${directors ? `<p class="detail-credit"><strong>Direção:</strong> ${directors}</p>` : ""}
          ${cast ? `<p class="detail-credit"><strong>Elenco:</strong> ${cast}</p>` : ""}
          <button class="watch-button detail-watch" type="button">
            ${render.playIconMarkup ? "" : ""}▶ Assistir
          </button>
        </div>
      </div>`;

    container.querySelector(".detail-watch")?.addEventListener("click", () => {
      onWatch && onWatch(movie.id, movie.title);
    });
  }

  window.FeflixMovies = {
    loadPopular,
    loadTrending,
    loadNowPlaying,
    loadTopRated,
    renderMovieDetails,
    ensureMovieGenres,
    formatDate,
    formatRuntime,
  };
})();
