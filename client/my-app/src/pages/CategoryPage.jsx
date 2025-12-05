import React, { useEffect, useState } from "react";
import axios from "axios";

export default function CategoryPage({ type = "movie" }) {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const appKey = import.meta.env.VITE_APP_API_KEY;
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  const [totalPages, setTotalPages] = useState(1); // for TMDb pagination

  useEffect(() => {
    (async () => {
      try {
        let results = [];
        let pages = 1;

        if (type === "anime") {
          // AniList popular anime
          const res = await axios.get(`${apiBase}/api/anime/popular`, {
            headers: { "x-api-key": appKey },
          });
          results = res.data.data; // AniList returns array directly
        } else {
          // TMDb movie or tv
          const res = await axios.get(`${apiBase}/api/discover/latest`, {
            params: { type, page },
            headers: { "x-api-key": appKey },
          });
          results = res.data.data.results;
          pages = res.data.data.total_pages || 1;
        }

        setItems(results);
        setTotalPages(pages);
      } catch (err) {
        console.error("Failed to fetch items:", err);
      }
    })();
  }, [type, page]);

  // Determine page title
  const pageTitle =
    type === "tv" ? "TV Series" : type === "anime" ? "Anime" : "Movies";

  return (
    <div>
      <h2 className="text-2xl mb-4">{pageTitle}</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {items.map((it) => (
          <a
            key={it.id}
            href={`/${type === "anime" ? "anime" : type}/${it.id}`}
          >
            <img
              src={
                type === "anime"
                  ? it.coverImage?.large || it.coverImage?.medium
                  : `https://image.tmdb.org/t/p/w300${it.poster_path}`
              }
              alt={
                type === "anime"
                  ? it.title?.romaji || it.title?.english
                  : it.title || it.name
              }
              className="rounded"
            />
            <div className="mt-2 text-sm">
              {type === "anime"
                ? it.title?.romaji || it.title?.english
                : it.title || it.name}
            </div>
          </a>
        ))}
      </div>

      {/* Pagination only for TMDb */}
      {type !== "anime" && (
        <div className="mt-6 flex justify-between">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1 bg-gray-800 rounded disabled:opacity-50"
            disabled={page === 1}
          >
            Prev
          </button>
          <div>
            Page {page} of {totalPages}
          </div>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1 bg-gray-800 rounded disabled:opacity-50"
            disabled={page === totalPages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
