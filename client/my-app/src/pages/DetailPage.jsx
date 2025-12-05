import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";

export default function DetailPage({ type = "movie" }) {
  const params = useParams();
  const id = params.id;
  const [data, setData] = useState(null);
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  const appKey = import.meta.env.VITE_APP_API_KEY;
  const token = localStorage.getItem("token");

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${apiBase}/api/movie/${id}`, {
          params: { type },
          headers: { "x-api-key": appKey },
        });
        setData(res.data.data);
      } catch (err) {
        console.error(err);
      }
    })();
  }, [id]);

  if (!data) return <div>Loading...</div>;

  const tm = data.tmdb;
  const trailer = data.trailer;
  const vidId = trailer ? new URL(trailer).searchParams.get("v") : null;

  async function saveFavorite() {
    if (!token) {
      return alert("Please login to save favorites");
    }
    try {
      const res = await axios.post(
        `${apiBase}/api/user/favorite`,
        { tmdbId: id, title: tm.title || tm.name, tmdbType: type },
        {
          headers: { "x-api-key": appKey, Authorization: `Bearer ${token}` },
        }
      );
      alert("Saved to favorites");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || "Failed to save favorite");
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div>
        <img
          src={`https://image.tmdb.org/t/p/w500${tm.poster_path}`}
          alt={tm.title || tm.name}
          className="rounded"
        />
      </div>
      <div className="col-span-2">
        <h1 className="text-3xl font-bold">{tm.title || tm.name}</h1>
        <p className="text-slate-300">{tm.overview}</p>

        <div className="mt-4 flex gap-3">
          <button
            onClick={saveFavorite}
            className="px-4 py-2 text-white bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 hover:bg-gradient-to-br focus:ring-4 focus:outline-none focus:ring-purple-300 dark:focus:ring-purple-800 font-medium rounded-lg text-center"
          >
            Save
          </button>
          {/* other actions */}
        </div>

        <div className="mt-6">
          {vidId ? (
            <iframe
              title="trailer"
              src={`https://www.youtube.com/embed/${vidId}`}
              className="w-full h-96 rounded"
              allowFullScreen
            ></iframe>
          ) : (
            <div>No trailer available</div>
          )}
        </div>
      </div>
    </div>
  );
}
