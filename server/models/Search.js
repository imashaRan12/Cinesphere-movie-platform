// server/models/Search.js
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const SearchSchema = new Schema({
  title: String,
  genres: [String],
  release_date: String,
  poster_url: String,
  trailer_url: String,
  imdb_rating: String,
  runtime: String,
  plot: String,
  searched_by: {
    googleId: String,
    email: String,
    name: String,
  },
  searched_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Search", SearchSchema);
