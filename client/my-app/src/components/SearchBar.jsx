import React, { useState, useEffect } from "react";
import axios from "axios";
import debounce from "debounce";

export default function SearchBar() {
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const appKey = import.meta.env.VITE_APP_API_KEY;
  const apiBase = import.meta.env.VITE_API_BASE_URL;

  const fetchSuggest = debounce(async (val) => {
    if (!val.trim()) {
      setSuggestions([]);
      return;
    }

    try {
      // Fetch both movies and tv shows
      const [moviesRes, tvRes] = await Promise.all([
        axios.get(`${apiBase}/api/search/suggest`, {
          params: { q: val, type: "movie" },
          headers: { "x-api-key": appKey },
        }),
        axios.get(`${apiBase}/api/search/suggest`, {
          params: { q: val, type: "tv" },
          headers: { "x-api-key": appKey },
        }),
      ]);

      // Merge results
      const data = [
        ...(moviesRes.data.data || []),
        ...(tvRes.data.data || []),
      ].map((item) => ({
        ...item,
        year: item.release_date
          ? item.release_date.slice(0, 4)
          : item.first_air_date
          ? item.first_air_date.slice(0, 4)
          : "",
      }));

      setSuggestions(data);
    } catch (err) {
      console.error("suggest error", err);
      setSuggestions([]); // clear suggestions on error
    }
  }, 300);

  useEffect(() => {
    fetchSuggest(q);
  }, [q]);

  return (
    <div className="relative">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search Cinesphere"
        className="bg-transparent border border-slate-700 rounded px-3 py-2 w-96"
      />

      {suggestions.length > 0 && (
        <div className="absolute mt-1 bg-slate-900 rounded shadow-lg w-96 z-20 max-h-60 overflow-auto">
          {suggestions.map((s) => (
            <a
              key={s.id}
              href={`/movie/${s.id}`} // can adjust to `/tv/${s.id}` if needed
              className="flex items-center gap-3 px-3 py-2 hover:bg-slate-800"
            >
              {s.poster_path ? (
                <img
                  src={`https://image.tmdb.org/t/p/w92${s.poster_path}`}
                  alt={s.title}
                  className="w-12 h-16 object-cover rounded"
                />
              ) : (
                <div className="w-12 h-16 bg-slate-700 rounded flex items-center justify-center text-xs text-slate-400">
                  No Image
                </div>
              )}
              <div className="text-sm flex flex-col">
                <span>{s.title}</span>
                {s.year && (
                  <span className="text-xs text-slate-400">{s.year}</span>
                )}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
