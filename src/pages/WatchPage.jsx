import { useState, useMemo, useEffect, useCallback } from "react";
import { useParams, useNavigate, useSearchParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { useMovieDetail } from "../hooks/useMovies";
import { useFavorites } from "../hooks/useUserData";
import { saveWatchProgress, getSavedEpisodeTime } from "../utils/storage";
import { loadSubSettings, saveSubSettings } from "../utils/subtitles";
import VideoPlayer from "../components/movie/VideoPlayer";
import SubtitlePanel from "../components/movie/SubtitlePanel";
import MovieCard from "../components/movie/MovieCard";
import movieService from "../services/movieService";

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const EMPTY_SUB_TRACK = { name: "", cues: [], enabled: true, offset: 0, sourceUrl: "" };

export default function WatchPage() {
  const { type, id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: movie, loading } = useMovieDetail(id, type);
  const { isFavorite, toggle: toggleFav } = useFavorites();

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(`/${type}/${id}`);
    }
  };

  const servers = useMemo(() => movie?.episodes || [], [movie]);
  const initialServer = Number(searchParams.get("sv")) || 0;
  const initialEp = searchParams.get("ep") || null;

  const [prevId, setPrevId] = useState(id);
  const [serverIdx, setServerIdx] = useState(initialServer);
  const [episodeSlug, setEpisodeSlug] = useState(initialEp);
  const [playerMode, setPlayerMode] = useState("hls");
  const [autoNext, setAutoNext] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [epSearch, setEpSearch] = useState("");
  const [similarMovies, setSimilarMovies] = useState([]);
  const [subPanelOpen, setSubPanelOpen] = useState(false);
  const [sub1, setSub1] = useState(EMPTY_SUB_TRACK);
  const [sub2, setSub2] = useState(EMPTY_SUB_TRACK);
  const [subSettings, setSubSettings] = useState(() => loadSubSettings());

  const handleUpdateSubSettings = (next) => {
    setSubSettings(next);
    saveSubSettings(next);
  };

  if (prevId !== id) {
    setPrevId(id);
    setServerIdx(Number(searchParams.get("sv")) || 0);
    setEpisodeSlug(searchParams.get("ep") || null);
    setPlayerMode("hls");
    setEpSearch("");
    setSimilarMovies([]);
    setSub1(EMPTY_SUB_TRACK);
    setSub2(EMPTY_SUB_TRACK);
  }

  const safeServerIdx = serverIdx < servers.length ? serverIdx : 0;
  const activeServer = servers[safeServerIdx];
  const episodes = useMemo(() => activeServer?.server_data || [], [activeServer]);
  const activeEpisodeIndex = useMemo(() => {
    if (!episodes.length) return -1;
    const idx = episodes.findIndex((ep) => ep.slug === episodeSlug);
    return idx >= 0 ? idx : 0;
  }, [episodes, episodeSlug]);

  const activeEpisode = activeEpisodeIndex >= 0 ? episodes[activeEpisodeIndex] : null;
  const prevEpisode = activeEpisodeIndex > 0 ? episodes[activeEpisodeIndex - 1] : null;
  const nextEpisode =
    activeEpisodeIndex >= 0 && activeEpisodeIndex < episodes.length - 1
      ? episodes[activeEpisodeIndex + 1]
      : null;

  const hasM3u8 = Boolean(activeEpisode?.link_m3u8);
  const hasEmbed = Boolean(activeEpisode?.link_embed);
  const effectiveMode = playerMode === "hls" && hasM3u8 ? "hls" : "embed";

  const initialTime = useMemo(() => {
    if (!movie?.slug || !activeEpisode?.slug) return 0;
    return getSavedEpisodeTime(movie.slug, activeEpisode.slug);
  }, [movie?.slug, activeEpisode?.slug]);

  const handleSelectServer = (idx) => {
    setServerIdx(idx);
    setEpisodeSlug(null);
    setPlayerMode("hls");
    setSub1(EMPTY_SUB_TRACK);
    setSub2(EMPTY_SUB_TRACK);
    setSearchParams({ sv: String(idx) }, { replace: true });
  };

  const handleSelectEpisode = useCallback(
    (slug) => {
      setEpisodeSlug(slug);
      setPlayerMode("hls");
      setSub1(EMPTY_SUB_TRACK);
      setSub2(EMPTY_SUB_TRACK);
      setSearchParams({ sv: String(safeServerIdx), ep: slug }, { replace: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [safeServerIdx, setSearchParams]
  );

  // Save initial watch history entry when opening an episode
  useEffect(() => {
    if (!movie?.slug || !activeEpisode) return;
    saveWatchProgress({
      slug: movie.slug,
      id: movie.id,
      media_type: type || movie.media_type,
      title: movie.title,
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      year: movie.year,
      quality: movie.quality,
      lang: movie.lang,
      serverIdx: safeServerIdx,
      episodeSlug: activeEpisode.slug,
      episodeName: activeEpisode.name,
    });
  }, [movie, type, safeServerIdx, activeEpisode]);

  // Save playback time progress from HLS player
  const handleProgress = useCallback(
    (currentTime, duration) => {
      if (!movie?.slug || !activeEpisode) return;
      saveWatchProgress({
        slug: movie.slug,
        id: movie.id,
        media_type: type || movie.media_type,
        title: movie.title,
        poster_path: movie.poster_path,
        backdrop_path: movie.backdrop_path,
        year: movie.year,
        quality: movie.quality,
        lang: movie.lang,
        serverIdx: safeServerIdx,
        episodeSlug: activeEpisode.slug,
        episodeName: activeEpisode.name,
        currentTime,
        duration,
      });
    },
    [movie, type, safeServerIdx, activeEpisode]
  );

  const handleEnded = useCallback(() => {
    if (autoNext && nextEpisode) {
      handleSelectEpisode(nextEpisode.slug);
    }
  }, [autoNext, nextEpisode, handleSelectEpisode]);

  // Related movies
  const primaryGenreSlug = movie?.genres?.[0]?.slug || "";
  useEffect(() => {
    let active = true;
    if (!primaryGenreSlug) return;
    movieService
      .getByCategory(primaryGenreSlug, 1, { limit: 13 })
      .then((res) => {
        if (!active) return;
        setSimilarMovies((res.results || []).filter((m) => m.slug !== id).slice(0, 12));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [primaryGenreSlug, id]);

  const filteredEpisodes = useMemo(() => {
    const q = epSearch.trim().toLowerCase();
    if (!q) return episodes;
    return episodes.filter(
      (ep) => ep.name.toLowerCase().includes(q) || ep.slug.toLowerCase().includes(q)
    );
  }, [episodes, epSearch]);

  const favorited = movie?.slug ? isFavorite(movie.slug) : false;

  return (
    <>
      <Helmet>
        <title>
          {movie?.title
            ? `Đang xem: ${movie.title}${activeEpisode?.name ? ` - ${activeEpisode.name}` : ""}`
            : "Xem phim"}{" "}
          — SPACEMOVIE
        </title>
      </Helmet>

      {/* Cinema Mode Overlay */}
      {cinemaMode && (
        <div
          onClick={() => setCinemaMode(false)}
          className="fixed inset-0 bg-black/95 z-30 transition-opacity cursor-pointer"
          aria-label="Bật đèn"
        />
      )}

      <div className="min-h-screen bg-cinema-black pt-16">
        {/* Top bar with back button */}
        <div className="fixed top-0 inset-x-0 z-40 bg-cinema-black/85 backdrop-blur border-b border-cinema-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <button
              onClick={handleBack}
              className="btn-secondary text-sm py-2 px-4"
              aria-label="Quay lại"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Quay lại
            </button>

            <Link to="/" className="font-display text-cinema-gold text-xl font-bold tracking-wider hidden sm:block">
              SPACEMOVIE
            </Link>

            <Link to="/" className="btn-secondary text-sm py-2 px-4" aria-label="Trang chủ">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l9-9 9 9M5 10v10h14V10" />
              </svg>
              <span className="hidden sm:inline">Trang chủ</span>
            </Link>
          </div>
        </div>

        {/* Player */}
        <div className={`bg-black w-full relative ${cinemaMode ? "z-40" : ""}`}>
          <div className="max-w-7xl mx-auto">
            <div className="video-wrapper" style={{ paddingBottom: "56.25%", position: "relative", height: 0 }}>
              {hasM3u8 || hasEmbed ? (
                <VideoPlayer
                  key={`${safeServerIdx}-${activeEpisode?.slug}-${effectiveMode}`}
                  m3u8Url={activeEpisode?.link_m3u8}
                  embedUrl={activeEpisode?.link_embed}
                  mode={effectiveMode}
                  playbackRate={playbackRate}
                  initialTime={initialTime}
                  title={activeEpisode?.name || movie?.title || "Trình phát phim"}
                  poster={movie?.backdrop_path || ""}
                  sub1={sub1}
                  sub2={sub2}
                  subSettings={subSettings}
                  onFallbackEmbed={() => setPlayerMode("embed")}
                  onProgress={handleProgress}
                  onEnded={handleEnded}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-cinema-sub text-sm">
                  {loading ? "Đang tải trình phát..." : "Không có nguồn phát cho phim này."}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Player Controls Bar */}
        <div className={`bg-cinema-dark border-b border-cinema-border relative ${cinemaMode ? "z-40" : ""}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            {/* Prev / Next episode */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={!prevEpisode}
                onClick={() => prevEpisode && handleSelectEpisode(prevEpisode.slug)}
                className="px-3 py-1.5 rounded-lg text-xs sm:text-sm border border-cinema-border bg-cinema-card text-cinema-text hover:border-cinema-accent hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← Tập trước
              </button>
              <button
                type="button"
                disabled={!nextEpisode}
                onClick={() => nextEpisode && handleSelectEpisode(nextEpisode.slug)}
                className="px-3 py-1.5 rounded-lg text-xs sm:text-sm border border-cinema-border bg-cinema-card text-cinema-text hover:border-cinema-accent hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Tập sau →
              </button>

              {hasM3u8 && hasEmbed && (
                <div className="flex items-center bg-cinema-card border border-cinema-border rounded-lg p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPlayerMode("hls")}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      effectiveMode === "hls"
                        ? "bg-cinema-accent text-white font-semibold"
                        : "text-cinema-sub hover:text-white"
                    }`}
                  >
                    HLS (Không QC)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlayerMode("embed")}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      effectiveMode === "embed"
                        ? "bg-cinema-accent text-white font-semibold"
                        : "text-cinema-sub hover:text-white"
                    }`}
                  >
                    Embed (Dự phòng)
                  </button>
                </div>
              )}
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-2 flex-wrap">
              {effectiveMode === "hls" && (
                <>
                  <button
                    type="button"
                    onClick={() => setSubPanelOpen((v) => !v)}
                    className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm border transition-colors ${
                      subPanelOpen || sub1.cues.length > 0 || sub2.cues.length > 0
                        ? "bg-cinema-accent/20 text-cinema-accent border-cinema-accent/40 font-semibold"
                        : "bg-cinema-card text-cinema-sub border-cinema-border hover:text-white"
                    }`}
                  >
                    CC Song ngữ
                    {(sub1.cues.length > 0 || sub2.cues.length > 0) &&
                      ` (${(sub1.cues.length > 0 ? 1 : 0) + (sub2.cues.length > 0 ? 1 : 0)})`}
                  </button>

                  <select
                    aria-label="Tốc độ phát"
                    value={playbackRate}
                    onChange={(e) => setPlaybackRate(Number(e.target.value))}
                    className="bg-cinema-card border border-cinema-border text-cinema-text text-xs sm:text-sm rounded-lg px-2.5 py-1.5 outline-none focus:border-cinema-accent cursor-pointer"
                  >
                    {SPEED_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        Tốc độ {s}x
                      </option>
                    ))}
                  </select>

                  {episodes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setAutoNext((v) => !v)}
                      className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm border transition-colors ${
                        autoNext
                          ? "bg-green-500/20 text-green-400 border-green-500/30"
                          : "bg-cinema-card text-cinema-sub border-cinema-border hover:text-white"
                      }`}
                    >
                      Tự chuyển tập: {autoNext ? "Bật" : "Tắt"}
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => setCinemaMode((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm border transition-colors ${
                  cinemaMode
                    ? "bg-cinema-gold/20 text-cinema-gold border-cinema-gold/40"
                    : "bg-cinema-card text-cinema-sub border-cinema-border hover:text-white"
                }`}
              >
                {cinemaMode ? "☀ Bật đèn" : "🌙 Tắt đèn"}
              </button>

              {movie && (
                <button
                  type="button"
                  onClick={() => toggleFav(movie)}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm border transition-colors ${
                    favorited
                      ? "bg-cinema-accent/20 text-cinema-accent border-cinema-accent/40"
                      : "bg-cinema-card text-cinema-sub border-cinema-border hover:text-white"
                  }`}
                >
                  {favorited ? "♥ Đã thích" : "♡ Yêu thích"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Dual Subtitle Panel */}
        {subPanelOpen && effectiveMode === "hls" && (
          <div className={`relative ${cinemaMode ? "z-40" : ""}`}>
            <SubtitlePanel
              key={`${id}-${activeEpisode?.slug || "ep"}`}
              movie={movie}
              activeEpisode={activeEpisode}
              sub1={sub1}
              sub2={sub2}
              onChangeSub1={setSub1}
              onChangeSub2={setSub2}
              settings={subSettings}
              onChangeSettings={handleUpdateSubSettings}
            />
          </div>
        )}

        {/* Movie Info below player */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {loading ? (
            <div className="space-y-3">
              <div className="h-8 bg-cinema-card rounded w-1/3 skeleton" />
              <div className="h-4 bg-cinema-card rounded w-1/4 skeleton" />
            </div>
          ) : movie ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col sm:flex-row gap-6"
            >
              {/* Thumbnail */}
              {movie.poster_path && (
                <img src={movie.poster_path} alt={movie.title} className="w-24 h-36 object-cover rounded-xl flex-shrink-0 hidden sm:block" />
              )}

              <div className="flex-1">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-wide">
                      {movie.title}
                      {activeEpisode?.name && (
                        <span className="text-cinema-accent text-xl ml-2">
                          ({activeEpisode.name})
                        </span>
                      )}
                    </h1>
                    <div className="flex items-center gap-2.5 mt-2 flex-wrap">
                      {movie.year && (
                        <Link to={`/nam/${movie.year}`} className="text-cinema-sub text-sm hover:text-white">
                          {movie.year}
                        </Link>
                      )}
                      {movie.vote_average > 0 && (
                        <span className="text-cinema-gold text-sm flex items-center gap-1">
                          ★ {movie.vote_average.toFixed(1)}
                        </span>
                      )}
                      {movie.quality && (
                        <span className="badge bg-cinema-accent/20 text-cinema-accent">{movie.quality}</span>
                      )}
                      {movie.lang && (
                        <span className="badge bg-purple-500/20 text-purple-300">{movie.lang}</span>
                      )}
                      {movie.genres?.map((g) => (
                        <Link
                          key={g.slug || g.id}
                          to={`/the-loai/${g.slug}`}
                          className="badge bg-cinema-card border border-cinema-border text-cinema-sub hover:text-white hover:border-cinema-accent transition-colors"
                        >
                          {g.name}
                        </Link>
                      ))}
                    </div>
                    <p className="text-cinema-sub text-sm mt-3 leading-relaxed max-w-2xl line-clamp-3">
                      {movie.overview}
                    </p>
                  </div>

                  <Link
                    to={`/${type}/${id}`}
                    className="btn-secondary flex-shrink-0 text-sm py-2 px-4"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Chi tiết phim
                  </Link>
                </div>
              </div>
            </motion.div>
          ) : null}

          {/* Episodes */}
          {servers.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-8"
            >
              <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-1 h-7 bg-cinema-accent rounded-full" />
                  <h2 className="section-title text-2xl">Danh sách tập</h2>
                </div>

                {episodes.length > 15 && (
                  <input
                    type="text"
                    value={epSearch}
                    onChange={(e) => setEpSearch(e.target.value)}
                    placeholder="Tìm nhanh tập..."
                    className="bg-cinema-card border border-cinema-border rounded-lg px-3 py-1.5 text-sm text-white placeholder-cinema-muted outline-none focus:border-cinema-accent w-48"
                  />
                )}
              </div>

              {servers.length > 1 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {servers.map((srv, i) => (
                    <button
                      key={srv.server_name + i}
                      onClick={() => handleSelectServer(i)}
                      className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                        i === safeServerIdx
                          ? "bg-cinema-accent text-white border-cinema-accent"
                          : "bg-cinema-card text-cinema-sub border-cinema-border hover:border-cinema-accent"
                      }`}
                    >
                      {srv.server_name}
                    </button>
                  ))}
                </div>
              )}

              {filteredEpisodes.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-10 gap-2 max-h-80 overflow-y-auto pr-1">
                  {filteredEpisodes.map((ep) => {
                    const isActive = (activeEpisode?.slug || episodes[0]?.slug) === ep.slug;
                    return (
                      <button
                        key={ep.slug}
                        onClick={() => handleSelectEpisode(ep.slug)}
                        title={ep.name}
                        className={`px-2 py-2 rounded-lg text-sm font-medium border transition-colors truncate ${
                          isActive
                            ? "bg-cinema-accent text-white border-cinema-accent"
                            : "bg-cinema-card text-cinema-text border-cinema-border hover:border-cinema-accent hover:text-white"
                        }`}
                      >
                        {ep.name}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-cinema-sub text-sm">Không tìm thấy tập phim phù hợp.</p>
              )}
            </motion.section>
          )}

          {/* Notice */}
          <div className="mt-6 p-4 bg-cinema-card rounded-xl border border-cinema-border">
            <p className="text-cinema-sub text-sm flex items-center gap-2">
              <svg className="w-4 h-4 text-cinema-gold flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Nếu nguồn phát HLS bị chậm hoặc lỗi, hãy chuyển sang chế độ <strong>Embed (Dự phòng)</strong> hoặc đổi server khác.
            </p>
          </div>

          {/* Related Movies */}
          {similarMovies.length > 0 && (
            <section className="mt-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1 h-7 bg-cinema-accent rounded-full" />
                <h2 className="section-title text-2xl">Phim liên quan</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {similarMovies.map((m, i) => (
                  <MovieCard key={m.id} movie={m} index={i} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
