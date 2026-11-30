import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { useFavorites } from "../hooks/useUserData";
import MovieCard from "../components/movie/MovieCard";

export default function FavoritesPage() {
  const { favorites, clear } = useFavorites();

  return (
    <>
      <Helmet>
        <title>Phim yêu thích — SPACEMOVIE</title>
      </Helmet>

      <div className="min-h-screen pt-28 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between gap-4 flex-wrap mb-10"
          >
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-1 h-8 bg-cinema-accent rounded-full" />
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-wide">
                  Phim yêu thích
                </h1>
              </div>
              <p className="text-cinema-sub ml-4 text-sm">
                {favorites.length > 0
                  ? `${favorites.length} phim đã lưu`
                  : "Chưa có phim nào trong danh sách"}
              </p>
            </div>

            {favorites.length > 0 && (
              <button
                type="button"
                onClick={clear}
                className="px-4 py-2 text-sm text-cinema-sub hover:text-white border border-cinema-border hover:border-cinema-accent rounded-lg transition-colors"
              >
                Xóa tất cả
              </button>
            )}
          </motion.div>

          {favorites.length > 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
            >
              {favorites.map((movie, i) => (
                <MovieCard key={movie.slug} movie={movie} index={i % 18} />
              ))}
            </motion.div>
          ) : (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">❤️</div>
              <h3 className="text-white text-xl font-semibold mb-2">Danh sách yêu thích đang trống</h3>
              <p className="text-cinema-sub text-sm mb-6">
                Bấm vào biểu tượng trái tim trên bất kỳ bộ phim nào để lưu lại xem sau.
              </p>
              <Link to="/" className="btn-primary inline-flex">
                Khám phá phim ngay
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
