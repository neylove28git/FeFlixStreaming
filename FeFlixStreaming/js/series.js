/**
 * FeFlix — Séries
 * Carrega seções da home relacionadas a séries e monta a página de
 * detalhes (incluindo seleção de temporada/episódio).
 */
(() => {
  const api = window.FeflixAPI;
  const render = window.FeflixRender;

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
    return loadRow(trackEl, api.getPopularTv, "tv");
  }
  async function loadTrending(trackEl) {
    if (!trackEl) return;
    trackEl.innerHTML = `<p class="row-loading">Carregando…</p>`;
    try {
      const [data, rauls] = await Promise.all([api.getTrendingTv("week"), api.searchMulti("RAULS", 1).catch(() => ({ results: [] }))]);
      const raulsItem = (rauls.results || []).find(item => item.media_type === "tv" && /raul/i.test(item.name || ""));
      const seen = new Set();
      const trending = (data.results || []).filter(item => item.poster_path && !seen.has(item.id) && seen.add(item.id));
      if (raulsItem && !seen.has(raulsItem.id)) trending.unshift(raulsItem);
      render.renderRow(trackEl, trending.slice(0, 20), "tv");
    } catch (err) {
      render.renderRowError(trackEl, render.friendlyErrorMessage(err));
    }
  }
  function loadTopRated(trackEl) {
    return loadRow(trackEl, api.getTopRatedTv, "tv");
  }

  function episodeRowHTML(ep, seasonNumber) {
    const still = api.imageUrl(ep.still_path, "w300");
    return `
      <button class="episode-row" type="button" data-season="${seasonNumber}" data-episode="${ep.episode_number}">
        <span class="episode-thumb">
          ${still ? `<img src="${still}" alt="" loading="lazy"/>` : ""}
        </span>
        <span class="episode-text">
          <strong>${ep.episode_number}. ${render.escapeHtml(ep.name || "Episódio")}</strong>
          <span>${render.escapeHtml(ep.overview || "Sinopse não disponível.")}</span>
        </span>
      </button>`;
  }

  async function renderSeasonEpisodes(container, tvId, seasonNumber, onPlayEpisode) {
    container.innerHTML = `<p class="detail-loading">Carregando episódios…</p>`;
    try {
      const season = await api.getTvSeason(tvId, seasonNumber);
      const episodes = season.episodes || [];
      if (episodes.length === 0) {
        container.innerHTML = `<p class="row-empty">Nenhum episódio encontrado para esta temporada.</p>`;
        return;
      }
      container.innerHTML = episodes.map((ep) => episodeRowHTML(ep, seasonNumber)).join("");
      container.querySelectorAll(".episode-row").forEach((btn) => {
        btn.addEventListener("click", () => {
          onPlayEpisode(Number(btn.dataset.season), Number(btn.dataset.episode));
        });
      });
    } catch (err) {
      container.innerHTML = `<p class="detail-error">${render.friendlyErrorMessage(err)}</p>`;
    }
  }

  async function renderTvDetails(container, id, { onPlayEpisode }) {
    container.innerHTML = `<p class="detail-loading">Carregando detalhes…</p>`;
    let tv;
    try {
      tv = await api.getTvDetails(id);
    } catch (err) {
      container.innerHTML = `<p class="detail-error">${render.friendlyErrorMessage(err)}</p>`;
      return;
    }

    const backdrop = api.imageUrl(tv.backdrop_path, "w1280");
    const poster = api.imageUrl(tv.poster_path, "w342");
    const genres = (tv.genres || []).map((g) => g.name).join(", ");
    const cast = (tv.credits?.cast || [])
      .slice(0, 8)
      .map((c) => render.escapeHtml(c.name))
      .join(", ");
    const seasons = (tv.seasons || []).filter((s) => s.season_number > 0);

    container.innerHTML = `
      <div class="detail-backdrop" style="${backdrop ? `background-image:url('${backdrop}')` : ""}">
        <div class="detail-backdrop-fade"></div>
      </div>
      <div class="detail-body">
        ${poster ? `<img class="detail-poster" src="${poster}" alt="${render.escapeHtml(tv.name)}"/>` : ""}
        <div class="detail-info">
          <h2>${render.escapeHtml(tv.name)}</h2>
          <p class="detail-meta">
            ${tv.vote_average ? `⭐ ${tv.vote_average.toFixed(1)}` : ""}
            ${tv.number_of_seasons ? ` · ${tv.number_of_seasons} temporada(s)` : ""}
          </p>
          ${genres ? `<p class="detail-genres">${render.escapeHtml(genres)}</p>` : ""}
          <p class="detail-overview">${render.escapeHtml(tv.overview || "Sinopse não disponível.")}</p>
          ${cast ? `<p class="detail-credit"><strong>Elenco:</strong> ${cast}</p>` : ""}
        </div>
      </div>
      <div class="season-picker">
        <label for="season-select">Temporada</label>
        <select id="season-select">
          ${seasons
            .map((s) => `<option value="${s.season_number}">${render.escapeHtml(s.name)} (${s.episode_count} ep.)</option>`)
            .join("")}
        </select>
      </div>
      <div class="episode-list" id="episode-list"></div>`;

    const select = container.querySelector("#season-select");
    const episodeList = container.querySelector("#episode-list");

    const loadSeason = (seasonNumber) =>
      renderSeasonEpisodes(episodeList, id, seasonNumber, (season, episode) =>
        onPlayEpisode(id, season, episode, tv.name)
      );

    if (seasons.length > 0) {
      select?.addEventListener("change", () => loadSeason(Number(select.value)));
      loadSeason(Number(seasons[0].season_number));
    } else {
      episodeList.innerHTML = `<p class="row-empty">Nenhuma temporada encontrada para esta série.</p>`;
    }
  }

  window.FeflixSeries = {
    loadPopular,
    loadTrending,
    loadTopRated,
    renderTvDetails,
  };
})();
