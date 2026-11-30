import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { usePaginatedMovies, useCategories, useCountries } from "../hooks/useMovies";
import MovieCard from "../components/movie/MovieCard";
import FilterBar from "../components/movie/FilterBar";
import { DEFAULT_FILTERS } from "../utils/filters";
import { CardSkeleton } from "../components/ui/Skeleton";
import movieService from "../services/movieService";

export function MovieListPage({
  title,
  fetchFn,
  helmetTitle,
  enableFilters = true,
  hideCategory = false,
  hideCountry = false,
  hideYear = false,
  hideLang = false,
  resetKey = "",
}) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [prevResetKey, setPrevResetKey] = useState(resetKey);

  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    setFilters(DEFAULT_FILTERS);
  }

  const wrappedFetchFn = useCallback(
    (page) => fetchFn(page, enableFilters ? filters : undefined),
    [fetchFn, enableFilters, filters]
  );

  const { movies, loading, loadingMore, hasMore, totalItems, titlePage, loadMore } =
    usePaginatedMovies(wrappedFetchFn);
  const loaderRef = useRef(null);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
          loadMore();
        }
      },
      { rootMargin: "200px" }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loading, loadMore]);

  const displayTitle = title || titlePage || "Danh sách phim";

  return (
    <>
      <Helmet>
        <title>{helmetTitle || displayTitle} — SPACEMOVIE</title>
      </Helmet>

      <div className="min-h-screen pt-28 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-1 h-8 bg-cinema-accent rounded-full" />
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-wide">
                {displayTitle}
              </h1>
            </div>
            <p className="text-cinema-sub ml-4 text-sm">
              {loading
                ? "Đang tải..."
                : totalItems > 0
                ? `${movies.length} / ${totalItems.toLocaleString("vi-VN")} phim`
                : "Không có phim phù hợp"}
            </p>
          </motion.div>

          {/* Filter Bar */}
          {enableFilters && (
            <FilterBar
              filters={filters}
              onChange={setFilters}
              hideCategory={hideCategory}
              hideCountry={hideCountry}
              hideYear={hideYear}
              hideLang={hideLang}
            />
          )}

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {Array.from({ length: 18 }).map((_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          ) : movies.length > 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
            >
              {movies.map((movie, i) => (
                <MovieCard key={`${movie.id}-${i}`} movie={movie} index={i % 18} />
              ))}
            </motion.div>
          ) : (
            <div className="text-center py-20">
              <div className="text-5xl mb-4">🎬</div>
              <h3 className="text-white text-xl font-semibold mb-2">Không tìm thấy phim nào</h3>
              <p className="text-cinema-sub text-sm">Thử thay đổi bộ lọc hoặc đặt lại để xem thêm phim.</p>
            </div>
          )}

          {/* Loader trigger */}
          <div ref={loaderRef} className="mt-8">
            {loadingMore && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            )}
            {!hasMore && movies.length > 0 && (
              <p className="text-center text-cinema-sub py-8 text-sm">Đã hiển thị tất cả phim</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// ============================================================
// Specialized list pages
// ============================================================
const fetchPhimLe = (p, opts) => movieService.getPhimLe(p, opts);
const fetchPhimBo = (p, opts) => movieService.getPhimBo(p, opts);
const fetchTVShows = (p, opts) => movieService.getTVShows(p, opts);
const fetchAnime = (p, opts) => movieService.getAnime(p, opts);
const fetchVietsub = (p, opts) => movieService.getVietsub(p, opts);
const fetchThuyetMinh = (p, opts) => movieService.getThuyetMinh(p, opts);
const fetchLongTieng = (p, opts) => movieService.getLongTieng(p, opts);
const fetchTopRated = (p) => movieService.getTopRated(p);

export function MoviesPage() {
  return <MovieListPage title="Phim Lẻ" fetchFn={fetchPhimLe} helmetTitle="Phim Lẻ" />;
}

export function TVShowsPage() {
  return <MovieListPage title="Phim Bộ" fetchFn={fetchPhimBo} helmetTitle="Phim Bộ" />;
}

export function TVShowListPage() {
  return <MovieListPage title="TV Shows" fetchFn={fetchTVShows} helmetTitle="TV Shows" />;
}

export function AnimePage() {
  return <MovieListPage title="Hoạt Hình" fetchFn={fetchAnime} helmetTitle="Hoạt Hình" />;
}

export function VietsubPage() {
  return <MovieListPage title="Phim Vietsub" fetchFn={fetchVietsub} helmetTitle="Phim Vietsub" hideLang />;
}

export function ThuyetMinhPage() {
  return <MovieListPage title="Phim Thuyết Minh" fetchFn={fetchThuyetMinh} helmetTitle="Phim Thuyết Minh" hideLang />;
}

export function LongTiengPage() {
  return <MovieListPage title="Phim Lồng Tiếng" fetchFn={fetchLongTieng} helmetTitle="Phim Lồng Tiếng" hideLang />;
}

export function TopRatedPage() {
  return <MovieListPage title="Top IMDB" fetchFn={fetchTopRated} helmetTitle="Top IMDB" enableFilters={false} />;
}

export function CategoryPage() {
  const { slug } = useParams();
  const { categories } = useCategories();
  const matched = categories.find((c) => c.slug === slug);
  const fetchByCategory = useCallback((p, opts) => movieService.getByCategory(slug, p, opts), [slug]);
  const title = matched ? `Thể loại: ${matched.name}` : "";

  return (
    <MovieListPage
      title={title}
      helmetTitle={matched ? matched.name : "Thể loại"}
      fetchFn={fetchByCategory}
      hideCategory
      resetKey={`cat-${slug}`}
    />
  );
}

export function CountryPage() {
  const { slug } = useParams();
  const { countries } = useCountries();
  const matched = countries.find((c) => c.slug === slug);
  const fetchByCountry = useCallback((p, opts) => movieService.getByCountry(slug, p, opts), [slug]);
  const title = matched ? `Quốc gia: ${matched.name}` : "";

  return (
    <MovieListPage
      title={title}
      helmetTitle={matched ? matched.name : "Quốc gia"}
      fetchFn={fetchByCountry}
      hideCountry
      resetKey={`country-${slug}`}
    />
  );
}

export function YearPage() {
  const { year } = useParams();
  const fetchByYear = useCallback((p, opts) => movieService.getByYear(year, p, opts), [year]);

  return (
    <MovieListPage
      title={`Phim năm ${year}`}
      helmetTitle={`Phim năm ${year}`}
      fetchFn={fetchByYear}
      hideYear
      resetKey={`year-${year}`}
    />
  );
}
