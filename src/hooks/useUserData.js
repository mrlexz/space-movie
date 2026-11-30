import { useState, useEffect, useCallback } from "react";
import {
  getWatchHistory,
  removeWatchHistory,
  clearWatchHistory,
  getFavorites,
  toggleFavorite,
  clearFavorites,
  getSearchHistory,
  addSearchHistory,
  removeSearchHistory,
  clearSearchHistory,
  subscribeStorage,
} from "../utils/storage";

export function useWatchHistory() {
  const [history, setHistory] = useState(() => getWatchHistory());

  useEffect(() => {
    return subscribeStorage(() => setHistory(getWatchHistory()));
  }, []);

  const remove = useCallback((slug) => removeWatchHistory(slug), []);
  const clear = useCallback(() => clearWatchHistory(), []);

  return { history, remove, clear };
}

export function useFavorites() {
  const [favorites, setFavorites] = useState(() => getFavorites());

  useEffect(() => {
    return subscribeStorage(() => setFavorites(getFavorites()));
  }, []);

  const isFavorite = useCallback(
    (slug) => favorites.some((item) => item.slug === slug),
    [favorites]
  );
  const toggle = useCallback((movie) => toggleFavorite(movie), []);
  const clear = useCallback(() => clearFavorites(), []);

  return { favorites, isFavorite, toggle, clear };
}

export function useSearchHistory() {
  const [searchHistory, setSearchHistory] = useState(() => getSearchHistory());

  useEffect(() => {
    return subscribeStorage(() => setSearchHistory(getSearchHistory()));
  }, []);

  const add = useCallback((keyword) => addSearchHistory(keyword), []);
  const remove = useCallback((keyword) => removeSearchHistory(keyword), []);
  const clear = useCallback(() => clearSearchHistory(), []);

  return { searchHistory, add, remove, clear };
}
