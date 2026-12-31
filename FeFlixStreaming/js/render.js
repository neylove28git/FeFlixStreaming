/**
 * FeFlix — Helpers de renderização (compartilhados)
 */
(() => {
  const api = window.FeflixAPI;

  function posterCardHTML(item, mediaType) {
    const title = item.title || item.name || "Sem título";
    const poster = api.imageUrl(item.poster_path, "w342");
    const img = poster
      ? `<img src="${poster}" alt="${escapeHtml(title)}" loading="lazy"/>`
      : `<div class="poster-fallback">${escapeHtml(title)}</div>`;
    return `
      <div class="movie-card" data-title="${escapeHtml(title)}">
        <button class="poster-button" data-open="${mediaType}" data-id="${item.id}">
          ${img}
          <span class="poster-play" aria-hidden="true">${playIconSVG()}</span>
        </button>
        <h3>${escapeHtml(title)}</h3>
      </div>`;
  }

  function playIconSVG() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" viewBox="0 0 24 24" fill="currentColor"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>`;
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function renderRow(trackEl, items, mediaType) {
    if (!trackEl) return;
    if (!items || items.length === 0) {
      trackEl.innerHTML = `<p class="row-empty">Nenhum título disponível no momento.</p>`;
      return;
    }
    trackEl.innerHTML = items
      .filter((it) => it.poster_path)
      .map((it) => posterCardHTML(it, mediaType || (it.media_type === "tv" ? "tv" : "movie")))
      .join("");
  }

  function renderGrid(gridEl, items) {
    if (!gridEl) return;
    if (!items || items.length === 0) {
      gridEl.innerHTML = `<p class="row-empty">Nenhum título disponível no momento.</p>`;
      return;
    }
    gridEl.innerHTML = items
      .filter((it) => it.poster_path)
      .map((it) => posterCardHTML(it, it.media_type === "tv" ? "tv" : "movie"))
      .join("");
  }

  function renderRowError(trackEl, message) {
    if (!trackEl) return;
    trackEl.innerHTML = `<p class="row-empty row-error">${escapeHtml(message)}</p>`;
  }

  function friendlyErrorMessage(err) {
    if (err?.code === "NO_KEY") {
      return "A integração com o catálogo está indisponível no momento. Tente novamente mais tarde.";
    }
    if (err?.code === "NETWORK") {
      return "Falha de conexão com a TMDB. Verifique sua internet e tente novamente.";
    }
    if (err?.code === "HTTP") {
      return `A TMDB retornou um erro (código ${err.status}). Tente novamente em instantes.`;
    }
    return "Não foi possível carregar este conteúdo agora.";
  }

  function genreNames(genreIds, genreMap) {
    if (!genreIds || !genreMap) return "";
    return genreIds
      .map((id) => genreMap.get(id))
      .filter(Boolean)
      .join(", ");
  }

  window.FeflixRender = {
    posterCardHTML,
    renderRow,
    renderGrid,
    renderRowError,
    friendlyErrorMessage,
    escapeHtml,
    genreNames,
  };
})();
