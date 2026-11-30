import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useSearch, useCategories, useCountries } from "../../hooks/useMovies";
import { useFavorites, useSearchHistory } from "../../hooks/useUserData";

const NAV_ITEMS = [
  { label: "Trang chủ", to: "/" },
  { label: "Phim Lẻ", to: "/movies" },
  { label: "Phim Bộ", to: "/tv" },
  { label: "Hoạt Hình", to: "/anime" },
  { label: "TV Shows", to: "/tv-shows" },
];

const EXTRA_ITEMS = [
  { label: "Phim Vietsub", to: "/vietsub" },
  { label: "Phim Thuyết Minh", to: "/thuyet-minh" },
  { label: "Phim Lồng Tiếng", to: "/long-tieng" },
  { label: "Top IMDB", to: "/top-rated" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileSection, setMobileSection] = useState(null);
  const navigate = useNavigate();
  const searchRef = useRef(null);
  const navRef = useRef(null);

  const { results, loading } = useSearch(searchQuery);
  const { categories } = useCategories();
  const { countries } = useCountries();
  const { favorites } = useFavorites();
  const { searchHistory, add: addHistory, remove: removeHistory, clear: clearHistory } = useSearchHistory();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setOpenDropdown(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleSearchClick = (movie) => {
    if (searchQuery.trim().length >= 2) {
      addHistory(searchQuery.trim());
    }
    navigate(`/${movie.media_type === "tv" ? "tv" : "movie"}/${movie.slug}`);
    setSearchOpen(false);
    setSearchQuery("");
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim().length >= 2) {
      addHistory(searchQuery.trim());
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  const toggleDropdown = (name) => {
    setOpenDropdown((prev) => (prev === name ? null : name));
  };

  return (
    <>
      <motion.header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? "bg-cinema-dark/95 backdrop-blur-xl shadow-[0_4px_30px_rgba(0,0,0,0.5)]"
            : "bg-gradient-to-b from-black/75 to-transparent"
        }`}
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 flex-shrink-0">
              <div className="w-8 h-8 bg-cinema-accent rounded-lg flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-white fill-current">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" fill="none"/>
                </svg>
              </div>
              <span className="font-display text-2xl font-bold text-white tracking-wider">SPACEMOVIE</span>
            </Link>

            {/* Desktop Nav */}
            <nav ref={navRef} className="hidden lg:flex items-center gap-6">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setOpenDropdown(null)}
                  className={({ isActive }) =>
                    `nav-link relative ${isActive ? "text-white" : ""}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {item.label}
                      {isActive && (
                        <motion.div
                          layoutId="nav-indicator"
                          className="absolute -bottom-1 left-0 right-0 h-0.5 bg-cinema-accent rounded-full"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              ))}

              {/* Thể loại dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleDropdown("categories")}
                  className={`nav-link flex items-center gap-1 ${openDropdown === "categories" ? "text-white" : ""}`}
                >
                  Thể loại
                  <svg className={`w-3.5 h-3.5 transition-transform ${openDropdown === "categories" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <AnimatePresence>
                  {openDropdown === "categories" && categories.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute left-1/2 -translate-x-1/2 mt-3 w-[440px] max-h-96 overflow-y-auto bg-cinema-dark/95 backdrop-blur-xl border border-cinema-border rounded-xl p-3 shadow-2xl grid grid-cols-3 gap-1"
                    >
                      {categories.map((cat) => (
                        <Link
                          key={cat.slug}
                          to={`/the-loai/${cat.slug}`}
                          onClick={() => setOpenDropdown(null)}
                          className="px-2.5 py-1.5 rounded-lg text-sm text-cinema-sub hover:text-white hover:bg-cinema-card transition-colors truncate"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Quốc gia dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleDropdown("countries")}
                  className={`nav-link flex items-center gap-1 ${openDropdown === "countries" ? "text-white" : ""}`}
                >
                  Quốc gia
                  <svg className={`w-3.5 h-3.5 transition-transform ${openDropdown === "countries" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <AnimatePresence>
                  {openDropdown === "countries" && countries.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute left-1/2 -translate-x-1/2 mt-3 w-[440px] max-h-96 overflow-y-auto bg-cinema-dark/95 backdrop-blur-xl border border-cinema-border rounded-xl p-3 shadow-2xl grid grid-cols-3 gap-1"
                    >
                      {countries.map((country) => (
                        <Link
                          key={country.slug}
                          to={`/quoc-gia/${country.slug}`}
                          onClick={() => setOpenDropdown(null)}
                          className="px-2.5 py-1.5 rounded-lg text-sm text-cinema-sub hover:text-white hover:bg-cinema-card transition-colors truncate"
                        >
                          {country.name}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Khác / Ngôn ngữ dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleDropdown("more")}
                  className={`nav-link flex items-center gap-1 ${openDropdown === "more" ? "text-white" : ""}`}
                >
                  Thêm
                  <svg className={`w-3.5 h-3.5 transition-transform ${openDropdown === "more" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <AnimatePresence>
                  {openDropdown === "more" && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 mt-3 w-48 bg-cinema-dark/95 backdrop-blur-xl border border-cinema-border rounded-xl p-2 shadow-2xl flex flex-col gap-1"
                    >
                      {EXTRA_ITEMS.map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setOpenDropdown(null)}
                          className="px-3 py-2 rounded-lg text-sm text-cinema-sub hover:text-white hover:bg-cinema-card transition-colors"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              {/* Favorites Link */}
              <Link
                to="/favorites"
                className="relative p-2 text-cinema-sub hover:text-cinema-accent transition-colors"
                aria-label="Phim yêu thích"
                title="Phim yêu thích"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                {favorites.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-cinema-accent text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {favorites.length > 99 ? "99+" : favorites.length}
                  </span>
                )}
              </Link>

              {/* Search Button */}
              <button
                onClick={() => setSearchOpen(true)}
                className="p-2 text-cinema-sub hover:text-white transition-colors"
                aria-label="Tìm kiếm"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              {/* Mobile Menu */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden p-2 text-cinema-sub hover:text-white"
                aria-label="Menu"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {mobileOpen
                    ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  }
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-cinema-dark border-t border-cinema-border overflow-hidden max-h-[80vh] overflow-y-auto"
            >
              <div className="px-4 py-3 flex flex-col gap-1">
                {[...NAV_ITEMS, ...EXTRA_ITEMS].map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive ? "bg-cinema-accent text-white" : "text-cinema-sub hover:text-white hover:bg-cinema-card"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}

                {/* Mobile Categories */}
                <button
                  type="button"
                  onClick={() => setMobileSection(mobileSection === "cat" ? null : "cat")}
                  className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-cinema-sub hover:text-white hover:bg-cinema-card"
                >
                  <span>Thể loại</span>
                  <span>{mobileSection === "cat" ? "−" : "+"}</span>
                </button>
                {mobileSection === "cat" && (
                  <div className="grid grid-cols-2 gap-1 pl-3 pb-2">
                    {categories.map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/the-loai/${cat.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="px-2 py-1.5 text-xs text-cinema-sub hover:text-white truncate"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                )}

                {/* Mobile Countries */}
                <button
                  type="button"
                  onClick={() => setMobileSection(mobileSection === "country" ? null : "country")}
                  className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-cinema-sub hover:text-white hover:bg-cinema-card"
                >
                  <span>Quốc gia</span>
                  <span>{mobileSection === "country" ? "−" : "+"}</span>
                </button>
                {mobileSection === "country" && (
                  <div className="grid grid-cols-2 gap-1 pl-3 pb-2">
                    {countries.map((c) => (
                      <Link
                        key={c.slug}
                        to={`/quoc-gia/${c.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="px-2 py-1.5 text-xs text-cinema-sub hover:text-white truncate"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
            onClick={(e) => e.target === e.currentTarget && setSearchOpen(false)}
          >
            <motion.div
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              className="w-full max-w-2xl"
              ref={searchRef}
            >
              {/* Search Input */}
              <form onSubmit={handleSearchSubmit} className="relative">
                <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-cinema-sub" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  autoFocus
                  type="text"
                  placeholder="Tìm phim lẻ, phim bộ, hoạt hình... (Enter để lọc nâng cao)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-cinema-card border border-cinema-border rounded-xl py-4 pl-12 pr-12 text-white placeholder-cinema-muted outline-none focus:border-cinema-accent transition-colors text-base"
                />
                {loading && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <div className="w-5 h-5 border-2 border-cinema-accent border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </form>

              {/* Search History when input is short */}
              {searchQuery.trim().length < 2 && searchHistory.length > 0 && (
                <div className="mt-2 bg-cinema-card border border-cinema-border rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold text-cinema-sub uppercase tracking-wider">
                      Tìm kiếm gần đây
                    </span>
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="text-xs text-cinema-sub hover:text-cinema-accent transition-colors"
                    >
                      Xóa tất cả
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {searchHistory.map((kw) => (
                      <div
                        key={kw}
                        className="flex items-center gap-1.5 bg-cinema-dark border border-cinema-border rounded-full px-3 py-1 text-sm text-cinema-text"
                      >
                        <button
                          type="button"
                          onClick={() => setSearchQuery(kw)}
                          className="hover:text-cinema-accent transition-colors"
                        >
                          {kw}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeHistory(kw)}
                          aria-label={`Xóa ${kw}`}
                          className="text-cinema-muted hover:text-white text-xs"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Results */}
              {results.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 bg-cinema-card border border-cinema-border rounded-xl overflow-hidden max-h-96 overflow-y-auto"
                >
                  {results.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleSearchClick(item)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-cinema-border transition-colors text-left"
                    >
                      {item.poster_path ? (
                        <img src={item.poster_path} alt={item.title} className="w-10 h-14 object-cover rounded" />
                      ) : (
                        <div className="w-10 h-14 bg-cinema-border rounded flex items-center justify-center text-cinema-muted text-xs">N/A</div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium text-sm truncate">{item.title}</p>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className={`badge text-xs ${item.media_type === "tv" ? "bg-blue-500/20 text-blue-400" : "bg-cinema-accent/20 text-cinema-accent"}`}>
                            {item.media_type === "tv" ? "Phim bộ" : "Phim lẻ"}
                          </span>
                          {item.quality && <span className="text-cinema-text text-xs">{item.quality}</span>}
                          {item.lang && <span className="text-cinema-sub text-xs">{item.lang}</span>}
                          <span className="text-cinema-sub text-xs">{item.year || item.release_date?.slice(0, 4)}</span>
                          {item.vote_average > 0 && (
                            <span className="text-cinema-gold text-xs flex items-center gap-1">
                              ★ {item.vote_average.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full p-3 text-center text-sm text-cinema-accent hover:bg-cinema-border transition-colors border-t border-cinema-border"
                  >
                    Xem tất cả kết quả & bộ lọc nâng cao →
                  </button>
                </motion.div>
              )}

              {searchQuery.trim().length >= 2 && results.length === 0 && !loading && (
                <div className="mt-2 bg-cinema-card border border-cinema-border rounded-xl p-6 text-center text-cinema-sub">
                  Không có kết quả cho "{searchQuery.trim()}"
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
