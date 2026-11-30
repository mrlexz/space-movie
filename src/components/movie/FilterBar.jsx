import { useCategories, useCountries } from "../../hooks/useMovies";
import { DEFAULT_FILTERS } from "../../utils/filters";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1989 }, (_, i) => CURRENT_YEAR - i);

const SORT_OPTIONS = [
  { label: "Mới cập nhật", value: "modified.time:desc" },
  { label: "Mới đăng", value: "_id:desc" },
  { label: "Năm mới nhất", value: "year:desc" },
  { label: "Năm cũ nhất", value: "year:asc" },
];

const LANG_OPTIONS = [
  { label: "Tất cả ngôn ngữ", value: "" },
  { label: "Vietsub", value: "vietsub" },
  { label: "Thuyết minh", value: "thuyet-minh" },
  { label: "Lồng tiếng", value: "long-tieng" },
];

export default function FilterBar({
  filters,
  onChange,
  hideCategory = false,
  hideCountry = false,
  hideYear = false,
  hideLang = false,
}) {
  const { categories } = useCategories();
  const { countries } = useCountries();

  const sortValue = `${filters.sort_field || "modified.time"}:${filters.sort_type || "desc"}`;

  const hasActiveFilter =
    Boolean(filters.category) ||
    Boolean(filters.country) ||
    Boolean(filters.year) ||
    Boolean(filters.sort_lang) ||
    sortValue !== "modified.time:desc";

  const handleSortChange = (val) => {
    const [sort_field, sort_type] = val.split(":");
    onChange({ ...filters, sort_field, sort_type });
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_FILTERS });
  };

  const selectClass =
    "bg-cinema-card border border-cinema-border text-cinema-text text-sm rounded-lg px-3 py-2 outline-none focus:border-cinema-accent transition-colors cursor-pointer min-w-[140px]";

  return (
    <div className="bg-cinema-dark/70 border border-cinema-border rounded-xl p-4 mb-8">
      <div className="flex flex-wrap items-center gap-3">
        {!hideCategory && (
          <select
            aria-label="Lọc theo thể loại"
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className={selectClass}
          >
            <option value="">Tất cả thể loại</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        )}

        {!hideCountry && (
          <select
            aria-label="Lọc theo quốc gia"
            value={filters.country}
            onChange={(e) => onChange({ ...filters, country: e.target.value })}
            className={selectClass}
          >
            <option value="">Tất cả quốc gia</option>
            {countries.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        )}

        {!hideYear && (
          <select
            aria-label="Lọc theo năm"
            value={filters.year}
            onChange={(e) => onChange({ ...filters, year: e.target.value })}
            className={selectClass}
          >
            <option value="">Tất cả năm</option>
            {YEARS.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        )}

        {!hideLang && (
          <select
            aria-label="Lọc theo ngôn ngữ"
            value={filters.sort_lang}
            onChange={(e) => onChange({ ...filters, sort_lang: e.target.value })}
            className={selectClass}
          >
            {LANG_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Sắp xếp"
          value={sortValue}
          onChange={(e) => handleSortChange(e.target.value)}
          className={selectClass}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              Sắp xếp: {opt.label}
            </option>
          ))}
        </select>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 text-sm text-cinema-sub hover:text-white border border-cinema-border hover:border-cinema-accent rounded-lg transition-colors"
          >
            Đặt lại
          </button>
        )}
      </div>
    </div>
  );
}
