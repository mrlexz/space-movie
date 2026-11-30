import { createBrowserRouter, RouterProvider } from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import HomePage from "../pages/HomePage";
import {
  MoviesPage,
  TVShowsPage,
  TVShowListPage,
  TopRatedPage,
  AnimePage,
  VietsubPage,
  ThuyetMinhPage,
  LongTiengPage,
  CategoryPage,
  CountryPage,
  YearPage,
} from "../pages/MovieListPage";
import DetailPage from "../pages/DetailPage";
import WatchPage from "../pages/WatchPage";
import SearchPage from "../pages/SearchPage";
import FavoritesPage from "../pages/FavoritesPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "movies", element: <MoviesPage /> },
      { path: "tv", element: <TVShowsPage /> },
      { path: "tv-shows", element: <TVShowListPage /> },
      { path: "top-rated", element: <TopRatedPage /> },
      { path: "anime", element: <AnimePage /> },
      { path: "vietsub", element: <VietsubPage /> },
      { path: "thuyet-minh", element: <ThuyetMinhPage /> },
      { path: "long-tieng", element: <LongTiengPage /> },
      { path: "the-loai/:slug", element: <CategoryPage /> },
      { path: "quoc-gia/:slug", element: <CountryPage /> },
      { path: "nam/:year", element: <YearPage /> },
      { path: "movie/:id", element: <DetailPage mediaType="movie" /> },
      { path: "tv/:id", element: <DetailPage mediaType="tv" /> },
      { path: "search", element: <SearchPage /> },
      { path: "favorites", element: <FavoritesPage /> },
    ],
  },
  {
    path: "/watch/:type/:id",
    element: <WatchPage />,
  },
]);

export default function AppRouter() {
  return <RouterProvider router={router} />;
}
