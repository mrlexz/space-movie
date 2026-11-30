import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { useMovieDetail } from "../hooks/useMovies";
import { useFavorites } from "../hooks/useUserData";
import { DetailSkeleton } from "../components/ui/Skeleton";
import MovieCard from "../components/movie/MovieCard";
import movieService from "../services/movieService";

const POSTER_PLACEHOLDER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='300' fill='%231e1e2e'%3E%3Crect width='200' height='300'/%3E%3C/svg%3E";

const STATUS_LABEL = {
  completed: "Hoàn tất",
  ongoing: "Đang chiếu",
  trailer: "Sắp chiếu",
};

export default function DetailPage({ mediaType = "movie" }) {
  const { id } = useParams();
  const { data: movie, loading } = useMovieDetail(id, mediaType);
  const { isFavorite, toggle: toggleFav } = useFavorites();
  const [serverIdx, setServerIdx] = useState(0);
  const [similarMovies, setSimilarMovies] = useState([]);
  const [prevId, setPrevId] = useState(id);

  if (prevId !== id) {
    setPrevId(id);
    setServerIdx(0);
    setSimilarMovies([]);
  }

  const primaryGenreSlug = movie?.genres?.[0]?.slug || "";

  useEffect(() => {
    let active = true;
    if (!primaryGenreSlug) return;
    movieService
      .getByCategory(primaryGenreSlug, 1, { limit: 13 })
      .then((res) => {
        if (!active) return;
        const filtered = (res.results || [])
          .filter((m) => m.slug !== id)
          .slice(0, 12);
        setSimilarMovies(filtered);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [primaryGenreSlug, id]);

  if (loading) return <DetailSkeleton />;
  if (!movie) {
    return (
      <div className="min-h-screen flex items-center justify-center text-cinema-sub">
        Không tìm thấy phim
      </div>
    );
  }

  const year = movie.year || movie.release_date?.slice(0, 4);
  const statusText = STATUS_LABEL[movie.status] || movie.status;
  const servers = movie.episodes || [];
  const activeServer = servers[serverIdx] || servers[0];
  const episodes = activeServer?.server_data || [];

  return (
    <>
      <Helmet>
        <title>{movie.title} — SPACEMOVIE</title>
        <meta name="description" content={movie.overview?.slice(0, 160)} />
      </Helmet>

      {/* Backdrop Hero */}
      <div className="relative h-[65vh] min-h-[400px] overflow-hidden">
        {movie.backdrop_path && (
          <img src={movie.backdrop_path} alt={movie.title} className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-cinema-black via-cinema-black/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-cinema-black/60 to-transparent" />
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative -mt-48 z-10">
          <div className="flex flex-col md:flex-row gap-8">
            {/* Poster */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex-shrink-0"
            >
              <img
                src={movie.poster_path || POSTER_PLACEHOLDER}
                alt={movie.title}
                className="w-44 md:w-56 rounded-2xl shadow-2xl shadow-black/50 mx-auto md:mx-0"
              />
            </motion.div>

            {/* Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex-1 pt-4 md:pt-16"
            >
              {/* Title */}
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-wide mb-2">
                {movie.title}
              </h1>
              {movie.origin_title && movie.origin_title !== movie.title && (
                <p className="text-cinema-sub italic mb-4">{movie.origin_title}</p>
              )}

              {/* Meta badges */}
              <div className="flex flex-wrap items-center gap-2.5 mb-5">
                {movie.vote_average > 0 && (
                  <div className="flex items-center gap-1.5 bg-cinema-gold/10 border border-cinema-gold/30 rounded-full px-3 py-1">
                    <svg className="w-4 h-4 text-cinema-gold fill-current" viewBox="0 0 24 24">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    <span className="text-cinema-gold font-bold text-sm">{movie.vote_average.toFixed(1)}</span>
                    <span className="text-cinema-sub text-xs">/10</span>
                  </div>
                )}
                {year && (
                  <Link
                    to={`/nam/${year}`}
                    className="badge bg-cinema-card border border-cinema-border text-cinema-text hover:border-cinema-accent hover:text-white transition-colors"
                  >
                    {year}
                  </Link>
                )}
                {movie.quality && (
                  <span className="badge bg-cinema-accent/20 text-cinema-accent border border-cinema-accent/30">
                    {movie.quality}
                  </span>
                )}
                {movie.lang && (
                  <span className="badge bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    {movie.lang}
                  </span>
                )}
                {movie.time && (
                  <span className="badge bg-cinema-card border border-cinema-border text-cinema-text">
                    {movie.time}
                  </span>
                )}
                {movie.episode_current && (
                  <span className="badge bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    {movie.episode_current}
                    {movie.episode_total && movie.episode_total !== "1" && !movie.episode_current.includes("/")
                      ? ` / ${movie.episode_total}`
                      : ""}
                  </span>
                )}
                {statusText && (
                  <span className="badge bg-green-500/20 text-green-400 border border-green-500/20">
                    {statusText}
                  </span>
                )}
                {movie.chieurap && (
                  <span className="badge bg-cinema-gold/20 text-cinema-gold border border-cinema-gold/30">
                    Chiếu rạp
                  </span>
                )}
              </div>

              {/* Genres */}
              {movie.genres?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {movie.genres.map((g) => (
                    <Link
                      key={g.slug || g.id}
                      to={`/the-loai/${g.slug}`}
                      className="px-3 py-1 bg-cinema-border text-cinema-sub text-sm rounded-full hover:bg-cinema-accent hover:text-white transition-colors"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>
              )}

              {/* Countries, Director, Actor */}
              <div className="space-y-1.5 text-sm mb-6">
                {movie.countries?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-cinema-sub">
                    <span className="text-white font-semibold">Quốc gia:</span>
                    {movie.countries.map((c, idx) => (
                      <span key={c.slug || c.name}>
                        <Link
                          to={`/quoc-gia/${c.slug}`}
                          className="hover:text-cinema-accent transition-colors"
                        >
                          {c.name}
                        </Link>
                        {idx < movie.countries.length - 1 ? "," : ""}
                      </span>
                    ))}
                  </div>
                )}
                {movie.director?.length > 0 && (
                  <p className="text-cinema-sub">
                    <span className="text-white font-semibold">Đạo diễn: </span>
                    {movie.director.join(", ")}
                  </p>
                )}
                {movie.actor?.length > 0 && (
                  <p className="text-cinema-sub">
                    <span className="text-white font-semibold">Diễn viên: </span>
                    {movie.actor.join(", ")}
                  </p>
                )}
              </div>

              {/* Overview */}
              {movie.overview && (
                <p className="text-cinema-sub leading-relaxed mb-8 max-w-2xl">{movie.overview}</p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-3">
                <Link
                  to={`/watch/${mediaType}/${id}`}
                  className="btn-primary"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Xem ngay
                </Link>
                <button
                  type="button"
                  onClick={() => toggleFav(movie)}
                  className={`btn-secondary ${
                    isFavorite(movie.slug) ? "!border-cinema-accent !text-cinema-accent !bg-cinema-accent/15" : ""
                  }`}
                >
                  <svg className="w-5 h-5" fill={isFavorite(movie.slug) ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  {isFavorite(movie.slug) ? "Đã yêu thích" : "Yêu thích"}
                </button>
                {movie.trailerKey && (
                  <a
                    href={`#official-trailer`}
                    className="btn-secondary"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Xem Trailer
                  </a>
                )}
              </div>
            </motion.div>
          </div>

          {/* Episodes List */}
          {servers.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-14"
            >
              <div className="flex items-center gap-3 mb-5">
                <div className="w-1 h-7 bg-cinema-accent rounded-full" />
                <h2 className="section-title text-2xl">Danh sách tập</h2>
              </div>

              {servers.length > 1 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {servers.map((srv, i) => (
                    <button
                      key={srv.server_name + i}
                      type="button"
                      onClick={() => setServerIdx(i)}
                      className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                        i === serverIdx
                          ? "bg-cinema-accent text-white border-cinema-accent"
                          : "bg-cinema-card text-cinema-sub border-cinema-border hover:border-cinema-accent hover:text-white"
                      }`}
                    >
                      {srv.server_name}
                    </button>
                  ))}
                </div>
              )}

              {episodes.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-10 gap-2 max-h-72 overflow-y-auto pr-1">
                  {episodes.map((ep) => (
                    <Link
                      key={ep.slug}
                      to={`/watch/${mediaType}/${id}?sv=${serverIdx}&ep=${encodeURIComponent(ep.slug)}`}
                      title={ep.name}
                      className="px-2 py-2 rounded-lg text-sm font-medium text-center border bg-cinema-card text-cinema-text border-cinema-border hover:bg-cinema-accent hover:border-cinema-accent hover:text-white transition-colors truncate"
                    >
                      {ep.name}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-cinema-sub text-sm">Chưa có tập phim nào.</p>
              )}
            </motion.section>
          )}

          {/* Trailer */}
          {movie.trailerKey && (
            <motion.section
              id="official-trailer"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-14 scroll-mt-24"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1 h-7 bg-cinema-accent rounded-full" />
                <h2 className="section-title text-2xl">Official Trailer</h2>
              </div>
              <div className="video-wrapper rounded-2xl overflow-hidden shadow-2xl">
                <iframe
                  src={`https://www.youtube.com/embed/${movie.trailerKey}?rel=0`}
                  title="Trailer"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="rounded-2xl"
                />
              </div>
            </motion.section>
          )}

          {/* Similar Movies */}
          {similarMovies.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-16 pb-16"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-1 h-7 bg-cinema-accent rounded-full" />
                  <h2 className="section-title text-2xl">Có thể bạn cũng thích</h2>
                </div>
                {primaryGenreSlug && (
                  <Link
                    to={`/the-loai/${primaryGenreSlug}`}
                    className="text-cinema-sub text-sm hover:text-white transition-colors"
                  >
                    Xem thêm →
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {similarMovies.map((m, i) => (
                  <MovieCard key={m.id} movie={m} index={i} />
                ))}
              </div>
            </motion.section>
          )}
        </div>
      </div>
    </>
  );
}
