// ============================================================
// Client-side SRT / VTT parser & free subtitle search helper
// ============================================================

function parseTimestamp(raw) {
  if (!raw) return NaN;
  const clean = raw.trim().replace(",", ".");
  const parts = clean.split(":").map(Number);
  if (parts.some((n) => Number.isNaN(n))) return NaN;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return NaN;
}

function cleanCueText(raw) {
  return raw
    .replace(/\{\\[^}]+\}/g, "") // strip ASS tags like {\an8}
    .replace(/<[^>]+>/g, "") // strip HTML tags like <i>, <font>
    .replace(/\r/g, "")
    .trim();
}

export function parseSubtitles(content) {
  if (!content || typeof content !== "string") return [];
  const normalized = content
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");

  const blocks = normalized.split(/\n{2,}/);
  const cues = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trimEnd())
      .filter((l) => l.length > 0);

    if (!lines.length) continue;
    if (lines[0].startsWith("WEBVTT") || lines[0].startsWith("NOTE") || lines[0].startsWith("STYLE")) {
      continue;
    }

    const timeLineIndex = lines.findIndex((l) => l.includes("-->"));
    if (timeLineIndex === -1) continue;

    const timeLine = lines[timeLineIndex];
    const [startRaw, endAndSettings] = timeLine.split("-->");
    if (!startRaw || !endAndSettings) continue;

    const endRaw = endAndSettings.trim().split(/\s+/)[0];
    const start = parseTimestamp(startRaw);
    const end = parseTimestamp(endRaw);
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) continue;

    const text = cleanCueText(lines.slice(timeLineIndex + 1).join("\n"));
    if (!text) continue;

    cues.push({ start, end, text });
  }

  cues.sort((a, b) => a.start - b.start);
  return cues;
}

// Binary search for active subtitle text at currentTime (adjusted by offset)
export function findActiveCueText(cues, currentTime, offset = 0) {
  if (!cues?.length) return "";
  const t = currentTime - offset;
  let lo = 0;
  let hi = cues.length - 1;
  let candidate = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].start <= t) {
      candidate = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (candidate === -1) return "";

  // Collect overlapping cues near candidate
  const activeLines = [];
  for (let i = Math.max(0, candidate - 2); i <= Math.min(cues.length - 1, candidate + 1); i++) {
    if (cues[i].start <= t && t <= cues[i].end) {
      activeLines.push(cues[i].text);
    }
  }
  return activeLines.join("\n");
}

export function extractEpisodeNumber(slug = "", name = "") {
  const match =
    String(name).match(/(\d+)/) ||
    String(slug).match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

// Free community subtitle search via Wyzie Subs (no API key required)
export async function searchFreeSubtitles({
  tmdbId,
  mediaType = "movie",
  season = 1,
  episode = null,
  language = "en",
}) {
  if (!tmdbId) return [];
  const params = new URLSearchParams({
    id: String(tmdbId),
    language,
  });
  if (mediaType === "tv" && episode) {
    params.set("season", String(season || 1));
    params.set("episode", String(episode));
  }

  const res = await fetch(`https://sub.wyzie.ru/search?${params.toString()}`);
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data)) return [];

  return data
    .filter((item) => item?.url)
    .slice(0, 10)
    .map((item, idx) => ({
      id: item.id || `${language}-${idx}`,
      url: item.url,
      display: item.display || item.fileName || `${language.toUpperCase()} #${idx + 1}`,
      language: item.language || language,
      format: item.format || "srt",
    }));
}

export async function fetchAndParseSubtitleUrl(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Không thể tải file phụ đề");
  const text = await res.text();
  return parseSubtitles(text);
}

export function readSubtitleFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const cues = parseSubtitles(String(reader.result || ""));
        resolve(cues);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("Không thể đọc file phụ đề"));
    reader.readAsText(file, "UTF-8");
  });
}

// Persist subtitle appearance preferences
const SUB_SETTINGS_KEY = "spacemovie_sub_settings";

export const DEFAULT_SUB_SETTINGS = {
  fontSize: "md", // sm | md | lg
  bgMode: "soft", // soft | solid (solid helps cover hardsub)
  position: "bottom", // bottom | mid | high
};

export function loadSubSettings() {
  try {
    const raw = window.localStorage.getItem(SUB_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SUB_SETTINGS };
    return { ...DEFAULT_SUB_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SUB_SETTINGS };
  }
}

export function saveSubSettings(settings) {
  try {
    window.localStorage.setItem(SUB_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}
