import React, { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";

const API_BOOKMARKS = "http://localhost:8080/bookmarks";

type BookmarkRow = {
  id: number;
  user_id: number;
  movie_id: number;
  created_at: string;
};

// LẤY USER TỪ localStorage (KHÔNG CACHE)
const getCurrentUser = () => {
  const raw = localStorage.getItem("currentUser");
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export default function BookmarkButton({
  movieId,
  className,
  size = 20,
}: {
  movieId: number;
  className?: string;
  size?: number;
}) {
  const [userId, setUserId] = useState<number | null>(() => {
    const user = getCurrentUser();
    return user?.id ?? null;
  });

  const [loading, setLoading] = useState(false);
  const [bookmark, setBookmark] = useState<BookmarkRow | null>(null);

  /* ======================================================
     LẮNG NGHE USER LOGIN / LOGOUT (GIỐNG HEADER)
  ====================================================== */
  useEffect(() => {
    const syncUser = () => {
      const user = getCurrentUser();
      const nextUserId = user?.id ?? null;

      setUserId(nextUserId);

      // LOGOUT → RESET BOOKMARK
      if (!nextUserId) {
        setBookmark(null);
      }
    };

    window.addEventListener("user-updated", syncUser);

    return () => {
      window.removeEventListener("user-updated", syncUser);
    };
  }, []);

  /* ======================================================
     LOAD BOOKMARK THEO USER + MOVIE
  ====================================================== */
  useEffect(() => {
    if (!userId) return;

    let mounted = true;

    fetch(`${API_BOOKMARKS}?user_id=${userId}&movie_id=${movieId}`)
      .then((r) => r.json())
      .then((arr: BookmarkRow[]) => {
        if (!mounted) return;
        setBookmark(arr.length > 0 ? arr[0] : null);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [userId, movieId]);

  /* ======================================================
     TOGGLE BOOKMARK
  ====================================================== */
  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // CHƯA LOGIN → MỞ LOGIN MODAL
    if (!userId) {
      window.dispatchEvent(new Event("open-login-modal"));
      return;
    }

    if (loading) return;
    setLoading(true);

    try {
      // BỎ BOOKMARK
      if (bookmark) {
        const res = await fetch(`${API_BOOKMARKS}/${bookmark.id}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("DELETE failed");

        setBookmark(null);
        toast.info("Đã bỏ đánh dấu");
      }
      // THÊM BOOKMARK
      else {
        // tránh trùng bookmark (json-server)
        const existed: BookmarkRow[] = await fetch(
          `${API_BOOKMARKS}?user_id=${userId}&movie_id=${movieId}`
        ).then((r) => r.json());

        if (existed.length > 0) {
          setBookmark(existed[0]);
          return;
        }

        const payload = {
          user_id: userId,
          movie_id: movieId,
          created_at: new Date().toISOString(),
        };

        const res = await fetch(API_BOOKMARKS, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error("POST failed");

        const created: BookmarkRow = await res.json();
        setBookmark(created);
        toast.success("Đã đánh dấu phim");
      }
    } catch (err) {
      console.error(err);
      toast.error("Có lỗi xảy ra, thử lại sau");
    } finally {
      setLoading(false);
    }
  };

  const active = !!bookmark;

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      aria-label={active ? "Bỏ đánh dấu" : "Đánh dấu"}
      title={active ? "Bỏ đánh dấu" : "Đánh dấu"}
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 999,
        width: 36,
        height: 36,
        cursor: loading ? "not-allowed" : "pointer",
        opacity: loading ? 0.6 : 1,
      }}
    >
      <Bookmark
        size={size}
        style={{
          color: active ? "#fbbf24" : "#e5e7eb",
          fill: active ? "#fbbf24" : "transparent",
        }}
      />
    </button>
  );
}
