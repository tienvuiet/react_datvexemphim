import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const BOOKMARK_API = "http://localhost:8080/bookmarks";
const MOVIE_API = "http://localhost:8080/movies";

/* ===================== USER ===================== */
const getCurrentUser = () => {
  const storedUser = localStorage.getItem("currentUser");
  if (!storedUser) return null;

  try {
    return JSON.parse(storedUser);
  } catch {
    return null;
  }
};

/* ===================== TYPES ===================== */
interface Bookmark {
  id: number;
  user_id: number;
  movie_id: number;
  created_at: string;
}

interface Movie {
  id: number;
  title: string;
  image: string;
  release_date: string;
}

interface FavoriteMovie {
  id: number;
  title: string;
  image: string;
  release_date: string;
  bookmarked_at: string;
}

/* ===================== COMPONENT ===================== */
export default function FavoriteMovies() {
  /* ===== USER CORE (GIỐNG PROFILE) ===== */
  const [user, setUser] = useState<any>(() => getCurrentUser());
  const userId = user?.id ?? null;

  const [movies, setMovies] = useState<FavoriteMovie[]>([]);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  /* ======================================================
     LẮNG NGHE LOGIN / LOGOUT (GIỐNG ProfileUpdate)
  ====================================================== */
  useEffect(() => {
    const syncUser = () => {
      const updatedUser = getCurrentUser();

      // LOGOUT
      if (!updatedUser) {
        setUser(null);
        setMovies([]);
        setLoading(false);
        return;
      }

      setUser(updatedUser);
    };

    window.addEventListener("user-updated", syncUser);

    return () => {
      window.removeEventListener("user-updated", syncUser);
    };
  }, []);

  /* ======================================================
     LOAD FAVORITE KHI LOGIN
  ====================================================== */
  useEffect(() => {
    if (!userId) {
      setMovies([]);
      return;
    }

    const fetchFavorites = async () => {
      try {
        setLoading(true);

        const bookmarkRes = await axios.get(
          `${BOOKMARK_API}?user_id=${userId}`
        );
        const bookmarks: Bookmark[] = bookmarkRes.data;

        if (bookmarks.length === 0) {
          setMovies([]);
          return;
        }

        const favoriteRequests = bookmarks.map(async (bm) => {
          const movieRes = await axios.get(
            `${MOVIE_API}/${bm.movie_id}`
          );
          const movie: Movie = movieRes.data;

          return {
            id: movie.id,
            title: movie.title,
            image: movie.image,
            release_date: movie.release_date,
            bookmarked_at: bm.created_at,
          };
        });

        const favoriteMovies = await Promise.all(favoriteRequests);

        favoriteMovies.sort(
          (a, b) =>
            new Date(b.bookmarked_at).getTime() -
            new Date(a.bookmarked_at).getTime()
        );

        setMovies(favoriteMovies);
      } catch (err) {
        console.error("Load favorite movies error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [userId]);

  /* ===================== RENDER ===================== */
  if (!userId) {
    return (
      <div className="p-4 text-white">
        <h2 className="text-2xl font-bold mb-4">
          Phim Đã Đánh Dấu
        </h2>
        <p>Vui lòng đăng nhập để xem phim yêu thích.</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-6 text-white">
        Phim Đã Đánh Dấu
      </h2>

      {loading && <p className="text-white">Đang tải...</p>}

      {!loading && movies.length === 0 && (
        <p className="text-white">Chưa có phim yêu thích nào.</p>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {movies.map((movie) => (
          <div
            key={movie.id}
            onClick={() => navigate(`/movieDetail/${movie.id}`)}
            className="bg-[#1a1a1a] p-4 rounded-lg shadow-md cursor-pointer hover:scale-105 transition-transform"
          >
            <img
              src={movie.image}
              alt={movie.title}
              className="w-full h-[220px] object-cover rounded-lg"
            />

            <div className="mt-2">
              <p className="text-white font-semibold">
                {movie.title}
              </p>

              <p className="text-sm text-gray-400">
                Phát hành:{" "}
                {new Date(movie.release_date).toLocaleDateString("vi-VN")}
              </p>

              <p className="text-xs text-yellow-400 mt-1">
                Đã thêm:{" "}
                {new Date(movie.bookmarked_at).toLocaleString("vi-VN")}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
