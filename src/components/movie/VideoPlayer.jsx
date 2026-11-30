import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { findActiveCueText, DEFAULT_SUB_SETTINGS } from "../../utils/subtitles";

const FONT_SIZE_CLASS = {
  sm: { primary: "text-sm sm:text-base", secondary: "text-xs sm:text-sm" },
  md: { primary: "text-base sm:text-xl", secondary: "text-sm sm:text-lg" },
  lg: { primary: "text-lg sm:text-2xl", secondary: "text-base sm:text-xl" },
};

const POSITION_CLASS = {
  bottom: "bottom-12 sm:bottom-14",
  mid: "bottom-20 sm:bottom-24",
  high: "bottom-28 sm:bottom-32",
};

export default function VideoPlayer({
  m3u8Url,
  embedUrl,
  mode = "hls",
  playbackRate = 1,
  initialTime = 0,
  title = "Trình phát phim",
  poster = "",
  sub1 = null,
  sub2 = null,
  subSettings = DEFAULT_SUB_SETTINGS,
  onFallbackEmbed,
  onProgress,
  onEnded,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const lastSavedRef = useRef(0);
  const onProgressRef = useRef(onProgress);
  const onEndedRef = useRef(onEnded);
  const onFallbackRef = useRef(onFallbackEmbed);

  const [currentTime, setCurrentTime] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onEndedRef.current = onEnded;
    onFallbackRef.current = onFallbackEmbed;
  }, [onProgress, onEnded, onFallbackEmbed]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const useHls = mode === "hls" && Boolean(m3u8Url);

  // Attach HLS stream
  useEffect(() => {
    if (!useHls || !videoRef.current) return;
    const video = videoRef.current;
    let hls = null;
    let didSeek = false;

    const seekToInitial = () => {
      if (didSeek || !initialTime || initialTime < 5) return;
      if (video.duration && initialTime < video.duration - 15) {
        video.currentTime = initialTime;
      }
      didSeek = true;
    };

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
      });
      hls.loadSource(m3u8Url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.playbackRate = playbackRate;
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR && embedUrl) {
            onFallbackRef.current?.();
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else if (embedUrl) {
            onFallbackRef.current?.();
          }
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = m3u8Url;
      video.addEventListener("loadedmetadata", () => {
        seekToInitial();
        video.playbackRate = playbackRate;
        video.play().catch(() => {});
      });
    } else if (embedUrl) {
      onFallbackRef.current?.();
    }

    const handleLoadedMetadata = () => seekToInitial();
    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      const now = Date.now();
      if (now - lastSavedRef.current >= 5000 && video.duration > 0) {
        lastSavedRef.current = now;
        onProgressRef.current?.(video.currentTime, video.duration);
      }
    };
    const handleSeeked = () => setCurrentTime(video.currentTime);
    const handlePause = () => {
      if (video.duration > 0) {
        onProgressRef.current?.(video.currentTime, video.duration);
      }
    };
    const handleEnded = () => {
      if (video.duration > 0) {
        onProgressRef.current?.(video.duration, video.duration);
      }
      onEndedRef.current?.();
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("pause", handlePause);
    video.addEventListener("ended", handleEnded);

    return () => {
      if (video.duration > 0 && video.currentTime > 0) {
        onProgressRef.current?.(video.currentTime, video.duration);
      }
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("ended", handleEnded);
      if (hls) {
        hls.destroy();
      } else {
        video.removeAttribute("src");
        video.load();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useHls, m3u8Url, embedUrl]);

  // Update playbackRate dynamically
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const toggleContainerFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  if (useHls) {
    const line1 =
      sub1?.enabled && sub1?.cues?.length
        ? findActiveCueText(sub1.cues, currentTime, sub1.offset || 0)
        : "";
    const line2 =
      sub2?.enabled && sub2?.cues?.length
        ? findActiveCueText(sub2.cues, currentTime, sub2.offset || 0)
        : "";
    const hasSubLoaded = Boolean(sub1?.cues?.length || sub2?.cues?.length);
    const sizeCfg = FONT_SIZE_CLASS[subSettings?.fontSize] || FONT_SIZE_CLASS.md;
    const posClass = POSITION_CLASS[subSettings?.position] || POSITION_CLASS.bottom;
    const bgClass =
      subSettings?.bgMode === "solid"
        ? "bg-black/95 px-4 py-2 rounded-lg shadow-lg"
        : "bg-black/65 backdrop-blur-[2px] px-3 py-1 rounded-md";

    return (
      <div
        ref={containerRef}
        className="w-full h-full bg-black relative group"
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
      >
        <video
          ref={videoRef}
          controls
          playsInline
          poster={poster || undefined}
          className="w-full h-full bg-black"
        />

        {/* Dual Subtitle Overlay */}
        {(line1 || line2) && (
          <div
            className={`pointer-events-none absolute inset-x-4 ${posClass} z-20 flex flex-col items-center justify-end text-center gap-1`}
          >
            <div className={`${bgClass} max-w-[90%] space-y-1`}>
              {line1 && (
                <p className={`${sizeCfg.primary} font-semibold text-white whitespace-pre-line leading-snug drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}>
                  {line1}
                </p>
              )}
              {line2 && (
                <p className={`${sizeCfg.secondary} font-medium text-cinema-gold whitespace-pre-line leading-snug drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}>
                  {line2}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Fullscreen with Dual Subtitles button */}
        {hasSubLoaded && (
          <button
            type="button"
            onClick={toggleContainerFullscreen}
            title={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình (giữ phụ đề song ngữ)"}
            className="absolute top-3 right-3 z-20 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-black/70 text-white border border-white/20 hover:bg-cinema-accent hover:border-cinema-accent opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
          >
            {isFullscreen ? "Thu nhỏ" : "⛶ Fullscreen (CC)"}
          </button>
        )}
      </div>
    );
  }

  if (embedUrl) {
    return (
      <iframe
        src={embedUrl}
        allowFullScreen
        allow="autoplay; fullscreen"
        title={title}
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" }}
      />
    );
  }

  return null;
}
