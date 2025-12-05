// server/server.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const jwt = require("jsonwebtoken");
const axios = require("axios");
const rateLimit = require("express-rate-limit");

const Search = require("./models/Search");
const User = require("./models/User");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json());
app.use(
  cors({
    origin: process.env.FRONTEND_ROOT || "http://localhost:5173",
    credentials: true,
  })
);

// ----------------- Rate limiter (basic) -----------------
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 80,
});
app.use(limiter);

// ----------------- MongoDB -----------------
mongoose
  .connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => {
    console.error("MongoDB err", err);
    process.exit(1);
  });

// ----------------- Passport Google OAuth -----------------
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${
        process.env.BACKEND_ROOT || "http://localhost:4000"
      }/auth/google/callback`,
    },
    (accessToken, refreshToken, profile, done) => {
      // profile contains id, displayName, emails
      return done(null, profile);
    }
  )
);

app.use(passport.initialize());

app.use("/auth", require("./routes/auth"));

// ----------------- Helpers & Middlewares -----------------
function verifyApiKey(req, res, next) {
  const key = req.headers["x-api-key"] || req.query.api_key;
  if (!key || key !== process.env.APP_API_KEY) {
    return res.status(403).json({ error: "Invalid app API key" });
  }
  next();
}

async function verifyJwt(req, res, next) {
  const auth = req.headers["authorization"];
  if (!auth)
    return res.status(401).json({ error: "Missing Authorization header" });
  const parts = auth.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer")
    return res.status(401).json({ error: "Invalid Authorization format" });
  const token = parts[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    // fetch user from DB for convenience
    const User = require("./models/User");
    req.currentUser = await User.findById(payload.userId).select(
      "-passwordHash"
    );
    next();
  } catch (e) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

// ----------------- OAuth endpoints -----------------
app.get(
  "/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

app.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: `${process.env.FRONTEND_ROOT}/login`,
  }),
  async (req, res) => {
    try {
      const profile = req.user;
      const email = profile.emails?.[0]?.value || null;
      let user =
        (await User.findOne({ googleId: profile.id })) ||
        (await User.findOne({ email }));
      if (!user) {
        user = new User({
          provider: "google",
          googleId: profile.id,
          name: profile.displayName || profile.name?.givenName || "Google User",
          email,
        });
        await user.save();
      } else if (!user.googleId) {
        user.googleId = profile.id;
        await user.save();
      }
      const token = jwt.sign(
        {
          userId: user._id,
          provider: user.provider,
          name: user.name,
          email: user.email,
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      );

      const redirect = `${
        process.env.FRONTEND_ROOT || "http://localhost:5173"
      }/auth/success?token=${token}`;
      res.redirect(redirect);
    } catch (err) {
      console.error("Google callback error", err);
      res.redirect(`${process.env.FRONTEND_ROOT}/login?error=oauth`);
    }
  }
);

// ----------------- API: Aggregation endpoint -----------------

// GET /api/discover/latest?type=movie|tv&page=1&mode=hero|discover
app.get("/api/discover/latest", verifyApiKey, async (req, res) => {
  const type = req.query.type === "tv" ? "tv" : "movie";
  const page = parseInt(req.query.page || "1", 10);
  const mode = req.query.mode || "discover"; // 'hero' or 'discover'
  try {
    let url;
    const params = { api_key: process.env.TMDB_API_KEY, page };

    if (mode === "hero") {
      // for hero, prefer now_playing (movies) or popular (tv)
      if (type === "movie")
        url = "https://api.themoviedb.org/3/movie/now_playing";
      else url = "https://api.themoviedb.org/3/tv/popular";
    } else {
      // discover sorted by popularity (gives relevant recent/popular items)
      url = `https://api.themoviedb.org/3/discover/${type}`;
      params.sort_by = "popularity.desc";
      params.include_adult = false;
      // optionally prefer recent: params['primary_release_date.lte'] = new Date().toISOString().slice(0,10)
    }

    const resp = await axios.get(url, { params, timeout: 10000 });
    return res.json({ data: resp.data });
  } catch (err) {
    console.error("discover improved err", err?.response?.data || err.message);
    return res.status(500).json({ error: "Failed to fetch discover" });
  }
});

// GET /api/category/list?type=movie|tv
app.get("/api/category/list", verifyApiKey, async (req, res) => {
  const type = req.query.type === "tv" ? "tv" : "movie";
  try {
    const resp = await axios.get(
      `https://api.themoviedb.org/3/genre/${type}/list`,
      { params: { api_key: process.env.TMDB_API_KEY } }
    );
    res.json({ data: resp.data.genres });
  } catch (err) {
    console.error("genre err", err?.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch genres" });
  }
});

// GET /api/discover/byGenre?type=movie&genreId=xxx&page=1
app.get("/api/discover/byGenre", verifyApiKey, async (req, res) => {
  const type = req.query.type === "tv" ? "tv" : "movie";
  const genreId = req.query.genreId;
  const page = parseInt(req.query.page || "1", 10);
  if (!genreId) return res.status(400).json({ error: "genreId is required" });
  try {
    const resp = await axios.get(
      `https://api.themoviedb.org/3/discover/${type}`,
      {
        params: {
          api_key: process.env.TMDB_API_KEY,
          with_genres: genreId,
          page,
        },
      }
    );
    res.json({ data: resp.data });
  } catch (err) {
    console.error("discover by genre err", err?.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch by genre" });
  }
});

// GET /api/movie/:tmdbId  (returns aggregated detail + trailer)
app.get("/api/movie/:id", verifyApiKey, async (req, res) => {
  const id = req.params.id;
  const type = req.query.type === "tv" ? "tv" : "movie";
  try {
    const detailResp = await axios.get(
      `https://api.themoviedb.org/3/${type}/${id}`,
      {
        params: {
          api_key: process.env.TMDB_API_KEY,
          append_to_response: "external_ids,credits",
        },
        timeout: 10000,
      }
    );
    const detail = detailResp.data;

    // Try TMDb videos endpoint (official trailers often present)
    let videoKey = null;
    try {
      const videosResp = await axios.get(
        `https://api.themoviedb.org/3/${type}/${id}/videos`,
        {
          params: { api_key: process.env.TMDB_API_KEY },
          timeout: 8000,
        }
      );
      const vids = videosResp.data.results || [];
      // prefer official trailers of type 'Trailer' and site 'YouTube'
      const best =
        vids.find(
          (v) =>
            v.type === "Trailer" &&
            v.site === "YouTube" &&
            /official/i.test(v.name)
        ) ||
        vids.find((v) => v.type === "Trailer" && v.site === "YouTube") ||
        vids[0];
      if (best && best.site === "YouTube") videoKey = best.key;
    } catch (tvErr) {
      console.warn("tmdb videos error", tvErr?.message);
    }

    // fallback to YouTube search only if no TMDb videoKey
    if (!videoKey) {
      try {
        const yt = await axios.get(
          "https://www.googleapis.com/youtube/v3/search",
          {
            params: {
              key: process.env.YOUTUBE_API_KEY,
              part: "snippet",
              q: `${detail.title || detail.name} official trailer`,
              type: "video",
              maxResults: 1,
            },
            timeout: 8000,
          }
        );
        videoKey = yt.data?.items?.[0]?.id?.videoId || null;
      } catch (ytErr) {
        console.warn("YouTube fallback failed", ytErr?.message);
      }
    }

    const aggregated = {
      tmdb: detail,
      trailer: videoKey ? `https://www.youtube.com/watch?v=${videoKey}` : null,
    };
    res.json({ data: aggregated });
  } catch (err) {
    console.error(
      "movie detail improved err",
      err?.response?.data || err.message
    );
    res.status(500).json({ error: "Failed to fetch movie detail" });
  }
});

// Search suggestions: GET /api/search/suggest?q=star&page=1&type=movie|tv
app.get("/api/search/suggest", verifyApiKey, async (req, res) => {
  const q = (req.query.q || "").trim();
  const type = req.query.type === "tv" ? "tv" : "movie"; // movie or tv
  if (!q) return res.json({ data: [] });

  try {
    const resp = await axios.get(
      `https://api.themoviedb.org/3/search/${type}`,
      { params: { api_key: process.env.TMDB_API_KEY, query: q, page: 1 } }
    );

    const items = (resp.data.results || []).map((r) => ({
      id: r.id,
      title: r.title || r.name,
      poster_path: r.poster_path,
      year:
        type === "movie"
          ? r.release_date
            ? r.release_date.slice(0, 4)
            : ""
          : r.first_air_date
          ? r.first_air_date.slice(0, 4)
          : "",
      type, // optional: keep type for frontend
    }));

    res.json({ data: items });
  } catch (err) {
    console.error("suggest err", err?.response?.data || err.message);
    res.status(500).json({ error: "Failed to search" });
  }
});

app.get("/api/search", verifyApiKey, async (req, res) => {
  const q = (req.query.query || "").trim();
  if (!q) return res.status(400).json({ error: "query parameter is required" });

  try {
    // 1) TMDB search
    const type = req.query.type === "tv" ? "tv" : "movie";
    const tmdbSearch = await axios.get(
      `https://api.themoviedb.org/3/search/${type}`,
      {
        params: {
          api_key: process.env.TMDB_API_KEY,
          query: q,
          include_adult: false,
        },
        timeout: 10000,
      }
    );

    if (!tmdbSearch.data.results || tmdbSearch.data.results.length === 0) {
      return res.status(404).json({ error: "No results found" });
    }

    const first = tmdbSearch.data.results[0];
    const tmdbId = first.id;

    // 2) TMDB details (incl. external ids)
    const tmdbDetail = await axios.get(
      `https://api.themoviedb.org/3/${type}/${tmdbId}`,
      {
        params: {
          api_key: process.env.TMDB_API_KEY,
          append_to_response: "external_ids",
        },
        timeout: 10000,
      }
    );

    const detail = tmdbDetail.data;
    const imdb_id = detail.imdb_id; // may be null

    // 3) OMDb (prefer lookup by imdb_id)
    let omdb = null;
    if (imdb_id) {
      const r = await axios.get("https://www.omdbapi.com/", {
        params: { apikey: process.env.OMDB_API_KEY, i: imdb_id },
        timeout: 8000,
      });
      if (r.data && r.data.Response !== "False") omdb = r.data;
    }
    // fallback: search by title
    if (!omdb) {
      const r2 = await axios.get("https://www.omdbapi.com/", {
        params: {
          apikey: process.env.OMDB_API_KEY,
          t: detail.title,
          y: detail.release_date
            ? detail.release_date.split("-")[0]
            : undefined,
        },
        timeout: 8000,
      });
      if (r2.data && r2.data.Response !== "False") omdb = r2.data;
    }

    // 4) YouTube search for trailer
    const ytQuery = `${detail.title} official trailer`;
    const yt = await axios.get("https://www.googleapis.com/youtube/v3/search", {
      params: {
        key: process.env.YOUTUBE_API_KEY,
        part: "snippet",
        q: ytQuery,
        type: "video",
        maxResults: 1,
      },
    });

    const videoId =
      yt.data.items && yt.data.items[0] && yt.data.items[0].id.videoId
        ? yt.data.items[0].id.videoId
        : null;
    const trailer_url = videoId
      ? `https://www.youtube.com/watch?v=${videoId}`
      : null;

    // 5) Aggregate
    const aggregated = {
      title: detail.title,
      release_date: detail.release_date,
      genres: (detail.genres || []).map((g) => g.name),
      poster_url: detail.poster_path
        ? `https://image.tmdb.org/t/p/w500${detail.poster_path}`
        : null,
      trailer_url,
      imdb_rating: omdb ? omdb.imdbRating : null,
      runtime: omdb
        ? omdb.Runtime
        : detail.runtime
        ? `${detail.runtime} min`
        : null,
      plot: omdb ? omdb.Plot : detail.overview || null,
      external_refs: {
        tmdb_id: tmdbId,
        imdb_id: imdb_id || null,
        youtube_video_id: videoId || null,
      },
    };

    return res.json({ data: aggregated });
  } catch (err) {
    console.error("Search error", err?.response?.data || err.message);
    return res
      .status(500)
      .json({ error: "Failed to fetch data from external APIs" });
  }
});

// ----------------- API: Submit/save aggregated JSON -----------------

// POST /api/anime/search  { query }
app.post("/api/anime/search", verifyApiKey, async (req, res) => {
  const q = (req.body.query || "").trim();
  if (!q) return res.status(400).json({ data: [] });

  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 10) {
        media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
          id
          title { romaji english native }
          coverImage { large medium }
          bannerImage
          description(asHtml: false)
          episodes
          startDate { year month day }
        }
      }
    }
  `;
  try {
    const resp = await axios.post(
      "https://graphql.anilist.co",
      { query, variables: { search: q } },
      { timeout: 10000 }
    );
    const items = resp.data.data.Page.media;
    return res.json({ data: items });
  } catch (err) {
    console.error("anilist search err", err?.response?.data || err.message);
    return res.status(500).json({ error: "Failed to fetch anime" });
  }
});

// GET /api/anime/popular
app.get("/api/anime/popular", verifyApiKey, async (req, res) => {
  const query = `
    query {
      Page(page:1, perPage:12) {
        media(type: ANIME, sort: POPULARITY_DESC) {
          id
          title { romaji english }
          coverImage { large medium }
          bannerImage
        }
      }
    }
  `;
  try {
    const resp = await axios.post(
      "https://graphql.anilist.co",
      { query },
      { timeout: 10000 }
    );
    return res.json({ data: resp.data.data.Page.media });
  } catch (err) {
    console.error("anilist popular err", err?.response?.data || err.message);
    return res.status(500).json({ error: "Failed to fetch anime" });
  }
});

// Add to favorites (body: { tmdbId, title, type })
app.post("/api/user/favorite", verifyApiKey, verifyJwt, async (req, res) => {
  if (!req.currentUser) return res.status(401).json({ error: "Unauthorized" });
  const { tmdbId, tmdbType = "movie", title } = req.body;
  if (!tmdbId) return res.status(400).json({ error: "tmdbId required" });

  try {
    // check existing
    let saved = await Search.findOne({ "external_refs.tmdb_id": tmdbId });
    if (!saved) {
      // fetch TMDb details to store poster/title
      let poster_url = "";
      let realTitle = title || "Unknown";
      try {
        const det = await axios.get(
          `https://api.themoviedb.org/3/${tmdbType}/${tmdbId}`,
          {
            params: { api_key: process.env.TMDB_API_KEY },
            timeout: 8000,
          }
        );
        realTitle = det.data.title || det.data.name || realTitle;
        poster_url = det.data.poster_path
          ? `https://image.tmdb.org/t/p/w500${det.data.poster_path}`
          : "";
      } catch (e) {
        console.warn(
          "Failed to fetch tmdb detail when saving favorite",
          e?.message
        );
      }

      saved = new Search({
        title: realTitle,
        poster_url,
        external_refs: { tmdb_id: tmdbId },
        searched_by: {
          googleId: req.currentUser.googleId || null,
          email: req.currentUser.email || null,
          name: req.currentUser.name || null,
        },
      });
      await saved.save();
    }
    // add to user favorites
    await User.findByIdAndUpdate(req.currentUser._id, {
      $addToSet: { favorites: saved._id },
    });
    res.json({ ok: true, savedId: saved._id });
  } catch (err) {
    console.error("fav err", err);
    res.status(500).json({ error: "Failed to save favorite" });
  }
});

// Remove favorite
app.post(
  "/api/user/favorite/remove",
  verifyApiKey,
  verifyJwt,
  async (req, res) => {
    if (!req.currentUser)
      return res.status(401).json({ error: "Unauthorized" });
    const { savedId } = req.body;
    try {
      const User = require("./models/User");
      await User.findByIdAndUpdate(req.currentUser._id, {
        $pull: { favorites: savedId },
      });
      res.json({ ok: true });
    } catch (err) {
      console.error("fav remove err", err);
      res.status(500).json({ error: "Failed to remove favorite" });
    }
  }
);

// User profile
app.get("/api/user/profile", verifyApiKey, verifyJwt, async (req, res) => {
  if (!req.currentUser) return res.status(401).json({ error: "Unauthorized" });
  const User = require("./models/User");
  const u = await User.findById(req.currentUser._id).populate("favorites");
  res.json({ data: u });
});

app.post("/api/submit", verifyApiKey, verifyJwt, async (req, res) => {
  const body = req.body;
  if (!body || !body.title)
    return res.status(400).json({ error: "Missing data" });

  try {
    const doc = new Search({
      title: body.title,
      genres: body.genres || [],
      release_date: body.release_date || "",
      poster_url: body.poster_url || "",
      trailer_url: body.trailer_url || "",
      imdb_rating: body.imdb_rating || "",
      runtime: body.runtime || "",
      plot: body.plot || "",
      searched_by: {
        googleId: req.user.googleId,
        email: req.user.email,
        name: req.user.name,
      },
    });
    await doc.save();
    res.json({ ok: true, savedId: doc._id });
  } catch (err) {
    console.error("save error", err);
    res.status(500).json({ error: "Failed to save" });
  }
});

// ----------------- API: Get records (protected by app key) -----------------
app.get("/api/records", verifyApiKey, async (req, res) => {
  try {
    const recs = await Search.find().sort({ searched_at: -1 }).limit(200);
    res.json({ data: recs });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch records" });
  }
});

// ----------------- Start -----------------
app.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});
