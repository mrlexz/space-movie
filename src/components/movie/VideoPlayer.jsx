import { useEffect, useRef } from "react";
import Hls from "hls.js";

export default function VideoPlayer({
  m3u8Url,
  embedUrl,
  mode = "hls",
  playbackRate = 1,
  initialTime = 0,
  title = "Trình phát phim",
  poster = "",
  onFallbackEmbed,
  onProgress,
  onEnded,
}) {
  const videoRef = useRef(null);
  const lastSavedRef = useRef(0);
  const onProgressRef = useRef(onProgress);
  const onEndedRef = useRef(onEnded);
  const onFallbackRef = useRef(onFallbackEmbed);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onEndedRef.current = onEnded;
    onFallbackRef.current = onFallbackEmbed;
  }, [onProgress, onEnded, onFallbackEmbed]);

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
      const now = Date.now();
      if (now - lastSavedRef.current >= 5000 && video.duration > 0) {
        lastSavedRef.current = now;
        onProgressRef.current?.(video.currentTime, video.duration);
      }
    };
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
    video.addEventListener("pause", handlePause);
    video.addEventListener("ended", handleEnded);

    return () => {
      if (video.duration > 0 && video.currentTime > 0) {
        onProgressRef.current?.(video.currentTime, video.duration);
      }
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("timeupdate", handleTimeUpdate);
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

  if (useHls) {
    return (
      <video
        ref={videoRef}
        controls
        playsInline
        poster={poster || undefined}
        className="w-full h-full bg-black"
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
      />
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
