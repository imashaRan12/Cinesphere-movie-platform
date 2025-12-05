import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const token = localStorage.getItem("token");
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  const appKey = import.meta.env.VITE_APP_API_KEY;
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${apiBase}/api/user/profile`, {
          headers: { "x-api-key": appKey, Authorization: `Bearer ${token}` },
        });
        setProfile(res.data.data);
      } catch (err) {
        console.error(err);
      }
    })();
  }, []);

  // Removed handleLogout function

  if (!profile) return <div>Loading profile...</div>;

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl">{profile.name}</h2>
      </div>

      <p>{profile.email}</p>
      <h1 className="text-2xl mt-6">Favorites</h1>
      <div className="grid grid-cols-3 gap-4 mt-3">
        {(profile.favorites || []).map((f) => (
          <a
            key={f._id}
            href={`/movie/${f.external_refs?.tmdb_id || ""}`}
            className="block"
          >
            <img
              src={`https://image.tmdb.org/t/p/w300${
                f.poster_url
                  ? f.poster_url.replace("https://image.tmdb.org/t/p/w500", "")
                  : ""
              }`}
              alt={f.title}
              className="rounded"
            />
            <div className="mt-1 text-sm">{f.title}</div>
          </a>
        ))}
      </div>
    </div>
  );
}
