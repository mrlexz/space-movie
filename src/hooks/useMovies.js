import { useState, useEffect, useCallback, useRef } from "react";
import movieService from "../services/movieService";

// Generic fetch hook
export function useFetch(fetchFn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    setLoading(true);
    setError(null);

    fetchFn()
      .then((result) => {
        if (isMounted.current) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted.current) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      isMounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error };
}

// Trending for hero
export function useTrending() {
  return useFetch(() => movieService.getTrending(), []);
}

// Paginated list hook
export function usePaginatedMovies(fetchFn, initialPage = 1) {
  const [movies, setMovies] = useState([]);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [titlePage, setTitlePage] = useState("");
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);

  const fetchMovies = useCallback(
    async (pageNum, append = false) => {
      const currentRequestId = ++requestIdRef.current;
      try {
        if (pageNum === 1) setLoading(true);
        else setLoadingMore(true);

        const result = await fetchFn(pageNum);
        if (currentRequestId !== requestIdRef.current) return;

        if (append) {
          setMovies((prev) => [...prev, ...result.results]);
        } else {
          setMovies(result.results);
          setTotalItems(result.total_items || result.results.length);
          if (result.title_page) setTitlePage(result.title_page);
        }
        setHasMore(pageNum < result.total_pages);
      } catch (err) {
        if (currentRequestId === requestIdRef.current) {
          setError(err.message);
        }
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [fetchFn]
  );

  useEffect(() => {
    setMovies([]);
    setPage(1);
    setTotalItems(0);
    setTitlePage("");
    fetchMovies(1, false);
  }, [fetchMovies]);

  const loadMore = useCallback(() => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchMovies(nextPage, true);
  }, [page, fetchMovies]);

  return { movies, loading, loadingMore, hasMore, totalItems, titlePage, error, loadMore };
}

// Taxonomy hooks
export function useCategories() {
  const { data, loading } = useFetch(() => movieService.getCategories(), []);
  return { categories: data || [], loading };
}

export function useCountries() {
  const { data, loading } = useFetch(() => movieService.getCountries(), []);
  return { countries: data || [], loading };
}

// Movie detail hook
export function useMovieDetail(id, type = "movie") {
  const fetchFn = type === "movie"
    ? () => movieService.getMovieDetail(id)
    : () => movieService.getTVDetail(id);
  return useFetch(fetchFn, [id, type]);
}

// Search hook with debounce & optional filters
export function useSearch(query, page = 1, options = null) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const debounceTimer = useRef(null);
  const optionsKey = JSON.stringify(options || {});

  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults([]);
      setTotalResults(0);
      setLoading(false);
      return;
    }

    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const parsedOptions = optionsKey ? JSON.parse(optionsKey) : {};
        const data = await movieService.search(query.trim(), page, parsedOptions);
        setResults(data.results || []);
        setTotalResults(data.total_items ?? data.total_results ?? data.results?.length ?? 0);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(debounceTimer.current);
  }, [query, page, optionsKey]);

  return { results, loading, totalResults };
}
