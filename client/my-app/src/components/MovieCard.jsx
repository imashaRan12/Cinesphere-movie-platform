import React from "react";

export default function MovieCard({ data }) {
  const ytEmbed = data.trailer_url
    ? (() => {
        const vid = data.trailer_url.split("v=")[1];
        return vid ? `https://www.youtube.com/embed/${vid}` : null;
      })()
    : null;

  return (
    <div className="bg-white rounded shadow p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="col-span-1">
        {data.poster_url ? (
          <img
            src={data.poster_url}
            alt={data.title}
            className="w-full rounded"
          />
        ) : (
          <div className="bg-slate-200 h-64 rounded" />
        )}
      </div>
      <div className="col-span-2">
        <h2 className="text-xl font-bold">{data.title}</h2>
        <p className="text-sm text-slate-500">
          {data.release_date} • {data.genres?.join(", ")}
        </p>
        <p className="mt-2">
          <strong>IMDb:</strong> {data.imdb_rating || "N/A"} •{" "}
          <strong>Runtime:</strong> {data.runtime || "N/A"}
        </p>
        <p className="mt-3 text-slate-700">{data.plot}</p>

        {ytEmbed && (
          <div className="mt-4">
            <div className="aspect-w-16 aspect-h-9">
              <iframe
                title="trailer"
                src={ytEmbed}
                allowFullScreen
                className="w-full h-64 rounded"
              ></iframe>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
