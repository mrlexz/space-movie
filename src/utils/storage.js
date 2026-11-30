const KEYS = {
  HISTORY: "spacemovie_watch_history",
  FAVORITES: "spacemovie_favorites",
  SEARCH: "spacemovie_search_history",
};

const STORAGE_EVENT = "spacemovie-storage-change";
const MAX_HISTORY = 24;
const MAX_SEARCH = 8;

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: { key } }));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function subscribeStorage(callback) {
  const onCustom = (e) => callback(e.detail?.key);
  const onNative = (e) => callback(e.key);
  window.addEventListener(STORAGE_EVENT, onCustom);
  window.addEventListener("storage", onNative);
  return () => {
    window.removeEventListener(STORAGE_EVENT, onCustom);
    window.removeEventListener("storage", onNative);
  };
}

function normalizeStoredImage(url) {
  if (!url || typeof url !== "string") return url;
  const match = url.match(/phimapi\.com\/image\.php\?url=(.+)$/i);
  if (match) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return url;
    }
  }
  return url;
}

// ============================================================
// Watch History (Continue Watching)
// ============================================================
export function getWatchHistory() {
  return readJson(KEYS.HISTORY, []).map((item) => ({
    ...item,
    poster_path: normalizeStoredImage(item.poster_path),
    backdrop_path: normalizeStoredImage(item.backdrop_path),
  }));
}

export function saveWatchProgress(entry) {
  if (!entry?.slug) return;
  const list = getWatchHistory();
  const existing = list.find((item) => item.slug === entry.slug);

  const nextItem = {
    slug: entry.slug,
    id: entry.id || entry.slug,
    media_type: entry.media_type || "movie",
    title: entry.title || existing?.title || "",
    poster_path: entry.poster_path || existing?.poster_path || null,
    backdrop_path: entry.backdrop_path || existing?.backdrop_path || null,
    year: entry.year || existing?.year || "",
    quality: entry.quality || existing?.quality || "",
    lang: entry.lang || existing?.lang || "",
    serverIdx: entry.serverIdx ?? existing?.serverIdx ?? 0,
    episodeSlug: entry.episodeSlug || existing?.episodeSlug || "",
    episodeName: entry.episodeName || existing?.episodeName || "",
    currentTime: typeof entry.currentTime === "number" ? entry.currentTime : (existing?.currentTime || 0),
    duration: typeof entry.duration === "number" ? entry.duration : (existing?.duration || 0),
    updatedAt: Date.now(),
  };

  const filtered = list.filter((item) => item.slug !== entry.slug);
  writeJson(KEYS.HISTORY, [nextItem, ...filtered].slice(0, MAX_HISTORY));
}

export function getSavedEpisodeTime(slug, episodeSlug) {
  const item = getWatchHistory().find((h) => h.slug === slug);
  if (!item) return 0;
  if (episodeSlug && item.episodeSlug && item.episodeSlug !== episodeSlug) return 0;
  return item.currentTime || 0;
}

export function removeWatchHistory(slug) {
  const filtered = getWatchHistory().filter((item) => item.slug !== slug);
  writeJson(KEYS.HISTORY, filtered);
}

export function clearWatchHistory() {
  writeJson(KEYS.HISTORY, []);
}

// ============================================================
// Favorites / Watchlist
// ============================================================
export function getFavorites() {
  return readJson(KEYS.FAVORITES, []).map((item) => ({
    ...item,
    poster_path: normalizeStoredImage(item.poster_path),
  }));
}

export function isFavoriteSlug(slug) {
  return getFavorites().some((item) => item.slug === slug);
}

export function toggleFavorite(movie) {
  if (!movie?.slug) return false;
  const list = getFavorites();
  const exists = list.some((item) => item.slug === movie.slug);
  if (exists) {
    writeJson(
      KEYS.FAVORITES,
      list.filter((item) => item.slug !== movie.slug)
    );
    return false;
  }
  const saved = {
    id: movie.id || movie.slug,
    slug: movie.slug,
    media_type: movie.media_type || "movie",
    title: movie.title || "",
    poster_path: movie.poster_path || null,
    year: movie.year || movie.release_date?.slice(0, 4) || "",
    release_date: movie.release_date || null,
    vote_average: movie.vote_average || 0,
    quality: movie.quality || "",
    lang: movie.lang || "",
    episode_current: movie.episode_current || "",
    savedAt: Date.now(),
  };
  writeJson(KEYS.FAVORITES, [saved, ...list]);
  return true;
}

export function clearFavorites() {
  writeJson(KEYS.FAVORITES, []);
}

// ============================================================
// Search History
// ============================================================
export function getSearchHistory() {
  return readJson(KEYS.SEARCH, []);
}

export function addSearchHistory(keyword) {
  const clean = (keyword || "").trim();
  if (clean.length < 2) return;
  const list = getSearchHistory().filter(
    (k) => k.toLowerCase() !== clean.toLowerCase()
  );
  writeJson(KEYS.SEARCH, [clean, ...list].slice(0, MAX_SEARCH));
}

export function removeSearchHistory(keyword) {
  const filtered = getSearchHistory().filter((k) => k !== keyword);
  writeJson(KEYS.SEARCH, filtered);
}

export function clearSearchHistory() {
  writeJson(KEYS.SEARCH, []);
}
