/**
 * FeFlix — Pesquisa
 * Busca direto na TMDB (search/multi) e diferencia filmes de séries.
 */
(() => {
  const api = window.FeflixAPI;
  const render = window.FeflixRender;

  let debounceTimer = null;

  function debounce(fn, delay) {
    return (...args) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => fn(...args), delay);
    };
  }

  async function runSearch(query, gridEl, statusEl) {
    const trimmed = query.trim();
    if (!trimmed) {
      gridEl.innerHTML = "";
      statusEl.textContent = "";
      return;
    }

    statusEl.textContent = "Buscando…";
    gridEl.innerHTML = `<p class="row-loading">Buscando…</p>`;

    try {
      const data = await api.searchMulti(trimmed);
      const results = (data.results || []).filter(
        (r) => (r.media_type === "movie" || r.media_type === "tv") && r.poster_path
      );

      if (results.length === 0) {
        gridEl.innerHTML = "";
        statusEl.textContent = `Nenhum resultado encontrado para "${render.escapeHtml(trimmed)}".`;
        return;
      }

      statusEl.textContent = `${results.length} resultado(s) para "${render.escapeHtml(trimmed)}"`;
      render.renderGrid(gridEl, results);
    } catch (err) {
      gridEl.innerHTML = "";
      statusEl.textContent = render.friendlyErrorMessage(err);
    }
  }

  window.FeflixSearch = {
    runSearch: debounce(runSearch, 400),
    runSearchImmediate: runSearch,
  };
})();
