import { useRef } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, Navigation, EffectFade } from "swiper/modules";
import { motion } from "framer-motion";
import { useTrending } from "../../hooks/useMovies";
import { HeroSkeleton } from "../ui/Skeleton";

export default function HeroSlider() {
  const { data: movies, loading } = useTrending();
  const progressRef = useRef(null);

  if (loading) return <HeroSkeleton />;
  if (!movies?.length) return null;

  return (
    <div className="relative h-[90vh] min-h-[580px] overflow-hidden">
      <Swiper
        modules={[Autoplay, Pagination, Navigation, EffectFade]}
        effect="fade"
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        navigation={true}
        loop={true}
        className="h-full"
        onAutoplayTimeLeft={(_, __, percentage) => {
          if (progressRef.current) {
            progressRef.current.style.width = `${(1 - percentage) * 100}%`;
          }
        }}
      >
        {movies.map((movie, index) => (
          <SwiperSlide key={movie.id}>
            <HeroSlide movie={movie} index={index} />
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10 z-20">
        <div ref={progressRef} className="h-full bg-cinema-accent transition-all duration-100 ease-linear" style={{ width: "0%" }} />
      </div>
    </div>
  );
}

function HeroSlide({ movie, index }) {
  const genres = movie.genres?.slice(0, 3) || [];
  const isTV = movie.media_type === "tv";
  const slug = movie.slug || movie.id;
  const linkTo = `/${isTV ? "tv" : "movie"}/${slug}`;

  return (
    <div className="relative h-full">
      {/* Background */}
      <div className="absolute inset-0">
        {movie.backdrop_path ? (
          <img
            src={movie.backdrop_path}
            alt={movie.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-cinema-dark" />
        )}
        {/* Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-cinema-black via-cinema-black/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-cinema-black via-cinema-black/20 to-transparent" />
        <div className="absolute inset-0 bg-cinema-black/20" />
      </div>

      {/* Content */}
      <div className="relative z-10 h-full flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-xl">
            {/* Badges */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="flex items-center gap-2 flex-wrap mb-4"
            >
              <span className="bg-cinema-accent text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                #{index + 1} Nổi bật
              </span>
              <span className={`badge ${isTV ? "bg-blue-500/30 text-blue-300 border border-blue-500/30" : "bg-cinema-accent/20 text-cinema-accent border border-cinema-accent/30"}`}>
                {isTV ? "Phim bộ" : "Phim lẻ"}
              </span>
              {movie.quality && (
                <span className="badge bg-white/15 text-white border border-white/20">
                  {movie.quality}
                </span>
              )}
              {movie.lang && (
                <span className="badge bg-purple-500/30 text-purple-200 border border-purple-400/30">
                  {movie.lang}
                </span>
              )}
              {movie.episode_current && (
                <span className="badge bg-cinema-gold/20 text-cinema-gold border border-cinema-gold/30">
                  {movie.episode_current}
                </span>
              )}
            </motion.div>

            {/* Title */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight tracking-wide text-shadow mb-4"
            >
              {movie.title}
            </motion.h1>

            {/* Meta */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-3 flex-wrap mb-4"
            >
              {movie.vote_average > 0 && (
                <div className="flex items-center gap-1.5 bg-cinema-gold/10 border border-cinema-gold/30 rounded-full px-3 py-1">
                  <svg className="w-4 h-4 text-cinema-gold fill-current" viewBox="0 0 24 24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  <span className="text-cinema-gold font-bold text-sm">{movie.vote_average.toFixed(1)}</span>
                </div>
              )}
              {(movie.year || movie.release_date) && (
                <span className="text-cinema-sub text-sm">{movie.year || movie.release_date.slice(0, 4)}</span>
              )}
              {genres.map((g) => (
                <span key={g.slug || g.name} className="text-cinema-sub text-sm border-l border-cinema-sub/30 pl-3">
                  {g.name}
                </span>
              ))}
            </motion.div>

            {/* Overview */}
            {movie.overview && (
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-cinema-sub leading-relaxed line-clamp-3 mb-8 text-sm sm:text-base"
              >
                {movie.overview}
              </motion.p>
            )}

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex items-center gap-3 flex-wrap"
            >
              <Link to={`/watch/${isTV ? "tv" : "movie"}/${slug}`} className="btn-primary text-sm">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Xem ngay
              </Link>
              <Link to={linkTo} className="btn-secondary text-sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Chi tiết
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
