import React, { useEffect, useState } from "react";
import axios from "axios";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";
const apiBase = import.meta.env.VITE_API_BASE_URL;
const appKey = import.meta.env.VITE_APP_API_KEY;

export default function Home() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${apiBase}/api/discover/latest`, {
          params: { type: "movie", mode: "hero", page: 1 },
          headers: { "x-api-key": appKey },
        });
        setItems(res.data.data.results.slice(0, 10));
      } catch (err) {
        console.error(err);
      }
    })();
  }, []);

  return (
    <div>
      <section className="relative h-[60vh] mb-8">
        <Swiper
          slidesPerView={1}
          modules={[Autoplay]}
          autoplay={{ delay: 4000 }}
          loop
        >
          {items.map((item) => (
            <SwiperSlide key={item.id}>
              <div
                style={{
                  backgroundImage: `url(https://image.tmdb.org/t/p/original${
                    item.backdrop_path || item.poster_path
                  })`,
                }}
                className="h-[60vh] bg-cover bg-center rounded-lg relative"
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent rounded-lg"></div>
                <div className="absolute bottom-8 left-8 max-w-2xl">
                  <h2 className="text-4xl font-bold">{item.title}</h2>
                  <p className="mt-2 text-slate-300 max-w-xl">
                    {item.overview?.slice(0, 200)}...
                  </p>
                  <a
                    href={`/movie/${item.id}`}
                    className="mt-4 inline-block px-4 py-2 text-purple-700 hover:text-white border border-purple-700 hover:bg-purple-800 focus:ring-4 focus:outline-none focus:ring-purple-300 font-medium rounded-lg text-center me-2 mb-2 dark:border-purple-400 dark:text-purple-400 dark:hover:text-white dark:hover:bg-purple-500 dark:focus:ring-purple-900"
                  >
                    Watch details
                  </a>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      <section className="space-y-8">
        <CategoryBlock type="movie" title="Popular Movies" />
        <CategoryBlock type="tv" title="Trending TV" />
        <CategoryBlock type="anime" title="Top Anime" />
      </section>
    </div>
  );
}

// small category preview block
function CategoryBlock({ type, title }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        let results = [];
        if (type === "anime") {
          const res = await axios.get(`${apiBase}/api/anime/popular`, {
            headers: { "x-api-key": appKey },
          });
          results = res.data.data.slice(0, 8);
        } else {
          const res = await axios.get(`${apiBase}/api/discover/latest`, {
            params: { type, page: 1 },
            headers: { "x-api-key": appKey },
          });
          results = res.data.data.results.slice(0, 8);
        }
        setItems(results);
      } catch (err) {
        console.error(err);
      }
    })();
  }, [type]);

  return (
    <div className="mb-10">
      <h3 className="text-3xl font-semibold mb-6">{title}</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {items.map((it) => (
          <a key={it.id} href={`/${type}/${it.id}`} className="block">
            <img
              src={
                type === "anime"
                  ? it.coverImage?.large || it.coverImage?.medium
                  : `https://image.tmdb.org/t/p/w500${it.poster_path}` // use w500 or w780
              }
              alt={it.title?.romaji || it.title || it.name}
              className="rounded w-full h-[400px] md:h-[400px] object-cover"
            />
          </a>
        ))}
      </div>
    </div>
  );
}
