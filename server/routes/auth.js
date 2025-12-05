// server/routes/auth.js
const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// helper to create token
function createToken(user) {
  return jwt.sign(
    {
      userId: user._id,
      provider: user.provider,
      name: user.name,
      email: user.email,
      username: user.username || null,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// Local signup
router.post(
  "/signup",
  [
    body("name").isLength({ min: 2 }),
    body("username").isLength({ min: 3 }),
    body("email").isEmail(),
    body("password").isLength({ min: 6 }),
  ],
  async (req, res) => {
    const errs = validationResult(req);
    if (!errs.isEmpty()) return res.status(400).json({ errors: errs.array() });

    const { name, username, email, password } = req.body;
    try {
      // unique checks
      if (await User.findOne({ $or: [{ username }, { email }] })) {
        return res
          .status(400)
          .json({ error: "Username or email already taken" });
      }
      const passwordHash = await bcrypt.hash(password, 12);
      const u = new User({
        provider: "local",
        name,
        username,
        email,
        passwordHash,
      });
      await u.save();
      const token = createToken(u);
      res.json({
        token,
        user: { name: u.name, username: u.username, email: u.email },
      });
    } catch (err) {
      console.error("signup err", err);
      res.status(500).json({ error: "Server error" });
    }
  }
);

// Local signin
router.post(
  "/signin",
  [body("usernameOrEmail").notEmpty(), body("password").notEmpty()],
  async (req, res) => {
    const { usernameOrEmail, password } = req.body;
    try {
      const user = await User.findOne({
        $or: [{ username: usernameOrEmail }, { email: usernameOrEmail }],
      }).select("+passwordHash");
      if (!user) return res.status(400).json({ error: "Invalid credentials" });

      const ok = await bcrypt.compare(password, user.passwordHash || "");
      if (!ok) return res.status(400).json({ error: "Invalid credentials" });

      const token = createToken(user);
      res.json({
        token,
        user: { name: user.name, username: user.username, email: user.email },
      });
    } catch (err) {
      console.error("signin err", err);
      res.status(500).json({ error: "Server error" });
    }
  }
);

module.exports = router;
