import React, { useState } from "react";
import axios from "axios";
import MovieCard from "../components/MovieCard";

export default function SearchPage({ token }) {
  const [q, setQ] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const apiBase = import.meta.env.VITE_API_BASE_URL;
  const appKey = import.meta.env.VITE_APP_API_KEY;

  async function handleSearch(e) {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await axios.get(`${apiBase}/api/search`, {
        params: { query: q },
        headers: { "x-api-key": appKey },
      });
      setResult(res.data.data);
    } catch (err) {
      alert(err.response?.data?.error || "Search failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!token) return alert("Please login first (Google).");
    try {
      const res = await axios.post(`${apiBase}/api/submit`, result, {
        headers: { "x-api-key": appKey, Authorization: `Bearer ${token}` },
      });
      alert("Saved! id: " + res.data.savedId);
    } catch (err) {
      alert(err.response?.data?.error || "Save failed");
    }
  }

  return (
    <div>
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search movie or TV show"
          className="flex-1 p-2 border rounded"
        />
        <button type="submit" className="px-4 bg-blue-600 text-white rounded">
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      <div className="mt-6">
        {result ? (
          <div>
            <MovieCard data={result} />
            <div className="mt-4">
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-green-600 text-white rounded"
              >
                Save search
              </button>
            </div>
          </div>
        ) : (
          <p className="text-slate-600">
            No result yet. Search to see details & trailer.
          </p>
        )}
      </div>
    </div>
  );
}
