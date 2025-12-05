# 🎬 Cinesphere

Cinesphere is a modern, movie and TV discovery platform.  
It lets users explore movies, TV shows, and anime, view trailers, sign in via Google or local accounts, and manage personal favorites — all in a sleek dark gradient UI.

---

## 📑 Table of Contents

- [✨ Key Features](#-key-features)
- [🖥️ Technology Stack](#️-technology-stack)
- [⚙️ Configuration & Setup](#️-configuration--setup)
  - [Backend](#backend)
  - [Frontend](#frontend)
  - [Environment Variables](#environment-variables)
- [🌐 External APIs Used](#-external-apis-used)
- [📸 Screenshots](#-screenshots)
- [🚀 Future Enhancements](#-future-enhancements)

---

## ✨ Key Features

- **Interactive UI** with hero slider and category sections (Movies, TV Series, Anime).
- **Search-as-you-type** with live suggestions.
- **Detailed pages** with posters, descriptions, cast, and embedded YouTube trailers.
- **User authentication**:
  - Google OAuth 2.0
  - Local sign-up/sign-in with username & password
- **User profile page** with saved favorites.
- **Dark + gradient theme** for a modern cinematic look.
- **Secure backend** with app-level API key, JWT authentication, and MongoDB persistence.

---

## 🖥️ Technology Stack

**Frontend**

- React (Vite.js)
- React Router
- TailwindCSS (dark + gradient styling)
- Swiper.js (hero carousel)
- Axios

**Backend**

- Node.js + Express
- MongoDB Atlas (Mongoose ODM)
- JWT Authentication (Google OAuth 2.0 + Local Auth)
- bcryptjs (password hashing)
- express-validator (form validation)

**Database**

- MongoDB Atlas (cloud-hosted, free tier)

**External APIs**

- [TMDb API](https://www.themoviedb.org/) – movie/TV/anime metadata
- [OMDb API](http://www.omdbapi.com/) – IMDb ratings & runtime
- [YouTube Data API](https://developers.google.com/youtube/v3) – trailers
- [Google OAuth 2.0](https://developers.google.com/identity) – authentication

---

## ⚙️ Configuration & Setup

### Backend

1. Navigate to server:

   ```bash
   cd server
   npm install
   ```

2. Create .env file:

   ```bash
   PORT=4000
   MONGODB_URI=your_mongodb_atlas_uri

    GOOGLE_CLIENT_ID=your_google_client_id
    GOOGLE_CLIENT_SECRET=your_google_client_secret
    BACKEND_ROOT=http://localhost:4000
    FRONTEND_ROOT=http://localhost:5173

    JWT_SECRET=your_jwt_secret

    TMDB_API_KEY=your_tmdb_api_key
    OMDB_API_KEY=your_omdb_api_key
    YOUTUBE_API_KEY=your_youtube_api_key

    APP_API_KEY=your_generated_app_api_key
   ```

3. Run server:

   ```bash
   npm run dev
   ```

### Frontend

1. Navigate to client:

   ```bash
   cd client/my-app
   npm install
   ```

2. Create .env file:

   ```bash
   VITE_API_BASE_URL=http://localhost:4000
   VITE_APP_API_KEY=your_generated_app_api_key
   ```

3. Run client:

   ```bash
   npm run dev
   ```

### Environment Variables

- Backend:

  - MONGODB_URI – MongoDB Atlas URI
  - TMDB_API_KEY, OMDB_API_KEY, YOUTUBE_API_KEY – external API keys
  - GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET – Google OAuth keys
  - JWT_SECRET – any random strong string
  - APP_API_KEY – generated application-level key for frontend ↔ backend requests

- Frontend:

  - VITE_API_BASE_URL – backend API URL
  - VITE_APP_API_KEY – must match backend APP_API_KEY

---

## 🌐 External APIs Used

- TMDb – discover latest/popular movies, genres, and details
- OMDb – IMDb ratings and additional metadata
- YouTube Data API – official trailers
- Google OAuth 2.0 – single sign-on

---

## 📸 Screenshots

![Home Page 1](./screenshots/1.png)

![Home Page 2](./screenshots/2.png)

![Home Page 3](./screenshots/3.png)

![Home Page 4](./screenshots/4.png)

![Sign In Page](./screenshots/5.png)

![Sign Up Page](./screenshots/6.png)

![Movie Details](./screenshots/7.png)

![Movie Search](./screenshots/8.png)

![TV Series Section](./screenshots/9.png)

![Profile Page](./screenshots/10.png)

---

## 🚀 Future Enhancements

- Add watchlist and ratings for users.
- Integrate AniList API for richer anime content.
- Enable server-side caching (Redis) for faster results.
- Add notifications & email verification for local accounts.
- Improve responsive design for mobile and TV-like experience.

---
