// server/models/User.js
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const UserSchema = new Schema({
  provider: { type: String, enum: ["local", "google"], default: "local" },
  googleId: { type: String, default: null },
  name: { type: String, required: true },
  username: { type: String, index: true, unique: true, sparse: true }, // only local users need username
  email: { type: String, index: true, unique: true, sparse: true },
  passwordHash: { type: String, select: false }, // only for local provider
  favorites: [{ type: Schema.Types.ObjectId, ref: "Search" }], // saved movie references
  created_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", UserSchema);
