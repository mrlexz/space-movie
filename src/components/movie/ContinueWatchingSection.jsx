import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useWatchHistory } from "../../hooks/useUserData";

const POSTER_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='180' fill='%231e1e2e'%3E%3Crect width='320' height='180'/%3E%3C/svg%3E";

function formatTime(sec) {
  if (!sec || sec <= 0) return "";
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export default function ContinueWatchingSection() {
  const { history, remove, clear } = useWatchHistory();

  if (!history.length) return null;

  return (
    <section className="mt-12">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-1 h-8 bg-cinema-gold rounded-full" />
          <h2 className="section-title">Tiếp tục xem</h2>
        </div>
        <button
          type="button"
          onClick={clear}
          className="text-cinema-sub text-sm hover:text-cinema-accent transition-colors"
        >
          Xóa tất cả
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
      >
        {history.slice(0, 8).map((item) => {
          const percent =
            item.duration > 0
              ? Math.min(100, Math.round((item.currentTime / item.duration) * 100))
              : 0;
          const query = new URLSearchParams();
          if (item.serverIdx) query.set("sv", String(item.serverIdx));
          if (item.episodeSlug) query.set("ep", item.episodeSlug);
          const qs = query.toString();
          const watchUrl = `/watch/${item.media_type || "movie"}/${item.slug}${qs ? `?${qs}` : ""}`;

          return (
            <div
              key={item.slug}
              className="group relative bg-cinema-card border border-cinema-border rounded-xl overflow-hidden hover:border-cinema-accent transition-colors"
            >
              <Link to={watchUrl} className="block">
                <div className="relative aspect-video overflow-hidden bg-cinema-dark">
                  <img
                    src={item.backdrop_path || item.poster_path || POSTER_PLACEHOLDER}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  {/* Play overlay */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-12 h-12 bg-cinema-accent rounded-full flex items-center justify-center shadow-lg">
                      <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>

                  {/* Episode badge */}
                  {item.episodeName && (
                    <span className="absolute bottom-3 left-3 badge bg-black/80 text-cinema-gold border border-cinema-gold/30">
                      {item.episodeName}
                    </span>
                  )}

                  {/* Time badge */}
                  {item.currentTime > 5 && item.duration > 0 && (
                    <span className="absolute bottom-3 right-3 text-[11px] text-white/90 bg-black/75 px-1.5 py-0.5 rounded">
                      {formatTime(item.currentTime)} / {formatTime(item.duration)}
                    </span>
                  )}

                  {/* Progress bar */}
                  {percent > 0 && (
                    <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
                      <div
                        className="h-full bg-cinema-accent"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="p-3">
                  <h3 className="text-white font-semibold text-sm truncate group-hover:text-cinema-accent transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-cinema-sub text-xs mt-0.5">
                    {item.year ? `${item.year}` : ""}
                    {item.lang ? `${item.year ? " • " : ""}${item.lang}` : ""}
                  </p>
                </div>
              </Link>

              {/* Remove button */}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  remove(item.slug);
                }}
                aria-label={`Xóa ${item.title} khỏi lịch sử`}
                title="Xóa khỏi lịch sử"
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/75 text-white/80 hover:bg-cinema-accent hover:text-white flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ✕
              </button>
            </div>
          );
        })}
      </motion.div>
    </section>
  );
}
