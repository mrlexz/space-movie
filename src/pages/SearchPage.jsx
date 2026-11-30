import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion, AnimatePresence } from "framer-motion";
import { useSearch } from "../hooks/useMovies";
import { useSearchHistory } from "../hooks/useUserData";
import MovieCard from "../components/movie/MovieCard";
import FilterBar from "../components/movie/FilterBar";
import { DEFAULT_FILTERS } from "../utils/filters";
import { CardSkeleton } from "../components/ui/Skeleton";

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const { results, loading, totalResults } = useSearch(query, 1, filters);
  const { searchHistory, add: addHistory, remove: removeHistory, clear: clearHistory } = useSearchHistory();

  useEffect(() => {
    const clean = query.trim();
    if (clean.length >= 2 && !loading && results.length > 0) {
      addHistory(clean);
    }
  }, [query, loading, results.length, addHistory]);

  return (
    <>
      <Helmet>
        <title>{query ? `Tìm kiếm: ${query}` : "Tìm kiếm"} — SPACEMOVIE</title>
      </Helmet>

      <div className="min-h-screen pt-28 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Search Header */}
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8 text-center">
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-wide mb-6">
              TÌM KIẾM
            </h1>
            <div className="relative max-w-xl mx-auto">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-cinema-sub" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Tìm phim lẻ, phim bộ, hoạt hình..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
                className="w-full bg-cinema-card border border-cinema-border rounded-xl py-4 pl-12 pr-10 text-white placeholder-cinema-muted outline-none focus:border-cinema-accent transition-colors text-lg"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-cinema-sub hover:text-white"
                  aria-label="Xóa từ khóa"
                >
                  ✕
                </button>
              )}
            </div>
            {query.trim().length >= 2 && !loading && (
              <p className="text-cinema-sub mt-3 text-sm">
                {totalResults > 0
                  ? `Tìm thấy ${totalResults.toLocaleString("vi-VN")} kết quả cho "${query.trim()}"`
                  : `Không có kết quả cho "${query.trim()}"`}
              </p>
            )}
          </motion.div>

          {/* Filter Bar */}
          {query.trim().length >= 2 && (
            <FilterBar filters={filters} onChange={setFilters} />
          )}

          {/* Results */}
          <AnimatePresence mode="wait">
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {Array.from({ length: 12 }).map((_, i) => <CardSkeleton key={i} />)}
              </div>
            ) : results.length > 0 ? (
              <motion.div
                key="results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
              >
                {results.map((item, i) => <MovieCard key={`${item.id}-${i}`} movie={item} index={i} />)}
              </motion.div>
            ) : query.trim().length >= 2 ? (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
                <div className="text-6xl mb-4">🎬</div>
                <h3 className="text-white text-xl font-semibold mb-2">Không tìm thấy kết quả</h3>
                <p className="text-cinema-sub">Thử từ khóa khác hoặc điều chỉnh bộ lọc</p>
              </motion.div>
            ) : (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-14">
                {searchHistory.length > 0 && (
                  <div className="max-w-xl mx-auto mb-10 text-left bg-cinema-card border border-cinema-border rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-cinema-sub uppercase tracking-wider">
                        Tìm kiếm gần đây
                      </span>
                      <button
                        type="button"
                        onClick={clearHistory}
                        className="text-xs text-cinema-sub hover:text-cinema-accent transition-colors"
                      >
                        Xóa tất cả
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {searchHistory.map((kw) => (
                        <div
                          key={kw}
                          className="flex items-center gap-1.5 bg-cinema-dark border border-cinema-border rounded-full px-3 py-1 text-sm text-cinema-text"
                        >
                          <button
                            type="button"
                            onClick={() => setQuery(kw)}
                            className="hover:text-cinema-accent transition-colors"
                          >
                            {kw}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeHistory(kw)}
                            aria-label={`Xóa ${kw}`}
                            className="text-cinema-muted hover:text-white text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-white text-xl font-semibold mb-2">Bắt đầu tìm kiếm</h3>
                <p className="text-cinema-sub">Nhập ít nhất 2 ký tự để tìm phim</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}
