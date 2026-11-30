import { useRef, useState } from "react";
import {
  searchFreeSubtitles,
  fetchAndParseSubtitleUrl,
  readSubtitleFile,
  extractEpisodeNumber,
} from "../../utils/subtitles";

function SubtitleSlot({
  label,
  accentClass,
  track,
  onChangeTrack,
  remoteOptions,
  onSelectRemote,
}) {
  const fileRef = useRef(null);
  const [loadingFile, setLoadingFile] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoadingFile(true);
    try {
      const cues = await readSubtitleFile(file);
      onChangeTrack({
        ...track,
        name: file.name,
        cues,
        enabled: true,
        offset: 0,
        sourceUrl: "",
      });
    } catch {
      // Ignore parse error
    } finally {
      setLoadingFile(false);
      e.target.value = "";
    }
  };

  return (
    <div className="bg-cinema-card border border-cinema-border rounded-xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${accentClass}`} />
          <span className="text-sm font-semibold text-white">{label}</span>
          {track.cues.length > 0 && (
            <span className="text-xs text-cinema-sub">({track.cues.length} dòng)</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {track.cues.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => onChangeTrack({ ...track, enabled: !track.enabled })}
                className={`px-2 py-0.5 rounded text-xs border transition-colors ${
                  track.enabled
                    ? "bg-green-500/20 text-green-400 border-green-500/30"
                    : "bg-cinema-dark text-cinema-sub border-cinema-border"
                }`}
              >
                {track.enabled ? "Đang bật" : "Đang ẩn"}
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeTrack({
                    name: "",
                    cues: [],
                    enabled: true,
                    offset: 0,
                    sourceUrl: "",
                  })
                }
                className="text-xs text-cinema-sub hover:text-cinema-accent transition-colors"
                title="Xóa phụ đề này"
              >
                Xóa
              </button>
            </>
          )}
        </div>
      </div>

      {/* Upload + Remote selector */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept=".srt,.vtt,text/vtt,application/x-subrip"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={loadingFile}
          className="px-3 py-1.5 rounded-lg text-xs bg-cinema-dark border border-cinema-border text-cinema-text hover:border-cinema-accent hover:text-white transition-colors"
        >
          {loadingFile ? "Đang đọc..." : "Nạp file .SRT / .VTT"}
        </button>

        {remoteOptions.length > 0 && (
          <select
            aria-label={`Chọn nguồn ${label}`}
            value={track.sourceUrl || ""}
            onChange={(e) => e.target.value && onSelectRemote(e.target.value)}
            className="flex-1 min-w-[160px] bg-cinema-dark border border-cinema-border text-cinema-text text-xs rounded-lg px-2.5 py-1.5 outline-none focus:border-cinema-accent cursor-pointer"
          >
            <option value="">-- Chọn bản phụ đề tìm được ({remoteOptions.length}) --</option>
            {remoteOptions.map((opt) => (
              <option key={opt.id} value={opt.url}>
                {opt.display}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Active file info + Time Offset */}
      {track.cues.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-cinema-border/60">
          <span className="text-xs text-cinema-sub truncate max-w-[200px]" title={track.name}>
            {track.name}
          </span>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-cinema-sub">Độ trễ:</span>
            <button
              type="button"
              onClick={() => onChangeTrack({ ...track, offset: Number((track.offset - 0.5).toFixed(1)) })}
              className="px-2 py-0.5 rounded bg-cinema-dark border border-cinema-border text-cinema-text hover:border-cinema-accent"
            >
              -0.5s
            </button>
            <button
              type="button"
              onClick={() => onChangeTrack({ ...track, offset: 0 })}
              className="px-2 py-0.5 rounded bg-cinema-dark border border-cinema-border text-cinema-gold min-w-[44px] text-center"
              title="Đặt lại 0s"
            >
              {track.offset > 0 ? `+${track.offset}s` : `${track.offset}s`}
            </button>
            <button
              type="button"
              onClick={() => onChangeTrack({ ...track, offset: Number((track.offset + 0.5).toFixed(1)) })}
              className="px-2 py-0.5 rounded bg-cinema-dark border border-cinema-border text-cinema-text hover:border-cinema-accent"
            >
              +0.5s
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SubtitlePanel({
  movie,
  activeEpisode,
  sub1,
  sub2,
  onChangeSub1,
  onChangeSub2,
  settings,
  onChangeSettings,
}) {
  const [searching, setSearching] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [enOptions, setEnOptions] = useState([]);
  const [viOptions, setViOptions] = useState([]);

  const handleAutoSearch = async () => {
    if (!movie?.tmdb_id) {
      setStatusMsg("Phim này chưa có TMDB ID để tự tìm phụ đề. Bạn có thể nạp file .SRT / .VTT thủ công bên dưới.");
      return;
    }

    setSearching(true);
    setStatusMsg("Đang tìm phụ đề Anh & Việt miễn phí...");
    try {
      const isTV = movie.tmdb_type === "tv" || movie.media_type === "tv";
      const epNum = isTV ? extractEpisodeNumber(activeEpisode?.slug, activeEpisode?.name) : null;

      const [enList, viList] = await Promise.all([
        searchFreeSubtitles({
          tmdbId: movie.tmdb_id,
          mediaType: isTV ? "tv" : "movie",
          season: movie.tmdb_season || 1,
          episode: epNum,
          language: "en",
        }),
        searchFreeSubtitles({
          tmdbId: movie.tmdb_id,
          mediaType: isTV ? "tv" : "movie",
          season: movie.tmdb_season || 1,
          episode: epNum,
          language: "vi",
        }),
      ]);

      setEnOptions(enList);
      setViOptions(viList);

      let loadedEn = false;
      let loadedVi = false;

      if (enList.length > 0) {
        try {
          const cues = await fetchAndParseSubtitleUrl(enList[0].url);
          if (cues.length > 0) {
            onChangeSub1({
              name: enList[0].display,
              cues,
              enabled: true,
              offset: 0,
              sourceUrl: enList[0].url,
            });
            loadedEn = true;
          }
        } catch {
          // ignore
        }
      }

      if (viList.length > 0) {
        try {
          const cues = await fetchAndParseSubtitleUrl(viList[0].url);
          if (cues.length > 0) {
            onChangeSub2({
              name: viList[0].display,
              cues,
              enabled: true,
              offset: 0,
              sourceUrl: viList[0].url,
            });
            loadedVi = true;
          }
        } catch {
          // ignore
        }
      }

      if (loadedEn && loadedVi) {
        setStatusMsg("Đã tự động nạp phụ đề song ngữ Anh + Việt!");
      } else if (loadedEn || loadedVi) {
        setStatusMsg(
          `Đã nạp được phụ đề ${loadedEn ? "Tiếng Anh" : "Tiếng Việt"}. Bạn có thể nạp thêm file .SRT/.VTT cho dòng còn lại.`
        );
      } else {
        setStatusMsg("Không tìm thấy phụ đề tự động cho tập này. Bạn có thể tải file .SRT/.VTT và nạp thủ công bên dưới.");
      }
    } catch {
      setStatusMsg("Không kết nối được máy chủ phụ đề miễn phí. Hãy thử nạp file .SRT/.VTT thủ công.");
    } finally {
      setSearching(false);
    }
  };

  const handleSelectRemote = async (url, list, currentTrack, setter) => {
    const matched = list.find((item) => item.url === url);
    setStatusMsg("Đang tải phụ đề đã chọn...");
    try {
      const cues = await fetchAndParseSubtitleUrl(url);
      setter({
        ...currentTrack,
        name: matched?.display || "Phụ đề",
        cues,
        enabled: true,
        offset: 0,
        sourceUrl: url,
      });
      setStatusMsg("");
    } catch {
      setStatusMsg("Không thể tải bản phụ đề này, thử chọn bản khác.");
    }
  };

  return (
    <div className="bg-cinema-dark/95 border-b border-cinema-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
        {/* Top row: Auto search + Display settings */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleAutoSearch}
              disabled={searching}
              className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-cinema-accent text-white hover:bg-red-700 disabled:opacity-60 transition-colors"
            >
              {searching ? "Đang tìm phụ đề..." : "Tự tìm phụ đề (Anh + Việt)"}
            </button>
            {statusMsg && <span className="text-xs text-cinema-sub">{statusMsg}</span>}
          </div>

          {/* Appearance settings */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Cỡ chữ phụ đề"
              value={settings.fontSize}
              onChange={(e) => onChangeSettings({ ...settings, fontSize: e.target.value })}
              className="bg-cinema-card border border-cinema-border text-cinema-text rounded-lg px-2.5 py-1.5 outline-none focus:border-cinema-accent cursor-pointer"
            >
              <option value="sm">Cỡ chữ: Nhỏ</option>
              <option value="md">Cỡ chữ: Vừa</option>
              <option value="lg">Cỡ chữ: Lớn</option>
            </select>

            <select
              aria-label="Nền phụ đề"
              value={settings.bgMode}
              onChange={(e) => onChangeSettings({ ...settings, bgMode: e.target.value })}
              className="bg-cinema-card border border-cinema-border text-cinema-text rounded-lg px-2.5 py-1.5 outline-none focus:border-cinema-accent cursor-pointer"
            >
              <option value="soft">Nền: Mờ nhẹ</option>
              <option value="solid">Nền: Đen đậm (Che hardsub)</option>
            </select>

            <select
              aria-label="Vị trí phụ đề"
              value={settings.position}
              onChange={(e) => onChangeSettings({ ...settings, position: e.target.value })}
              className="bg-cinema-card border border-cinema-border text-cinema-text rounded-lg px-2.5 py-1.5 outline-none focus:border-cinema-accent cursor-pointer"
            >
              <option value="bottom">Vị trí: Thấp</option>
              <option value="mid">Vị trí: Trung bình</option>
              <option value="high">Vị trí: Cao</option>
            </select>
          </div>
        </div>

        {/* Two subtitle slots */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <SubtitleSlot
            label="Phụ đề 1 (Dòng trên — Tiếng Anh)"
            accentClass="bg-white"
            track={sub1}
            onChangeTrack={onChangeSub1}
            remoteOptions={enOptions}
            onSelectRemote={(url) => handleSelectRemote(url, enOptions, sub1, onChangeSub1)}
          />
          <SubtitleSlot
            label="Phụ đề 2 (Dòng dưới — Tiếng Việt)"
            accentClass="bg-cinema-gold"
            track={sub2}
            onChangeTrack={onChangeSub2}
            remoteOptions={viOptions}
            onSelectRemote={(url) => handleSelectRemote(url, viOptions, sub2, onChangeSub2)}
          />
        </div>
      </div>
    </div>
  );
}
