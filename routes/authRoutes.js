const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is required in environment variables");
}

const makeToken = user =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );

const safeUser = user => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Name, valid email and password (minimum 8 characters) are required"
      });
    }

    if (await User.findOne({ email: email.toLowerCase() })) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12)
    });

    res.status(201).json({
      success: true,
      token: makeToken(user),
      user: safeUser(user)
    });
  } catch (e) {
    next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({
      email: String(email || "").toLowerCase()
    }).select("+password");

    if (!user || !(await bcrypt.compare(password || "", user.password))) {
      return res.status(401).json({
        success: false,
        message: "Incorrect email or password"
      });
    }

    res.json({
      success: true,
      token: makeToken(user),
      user: safeUser(user)
    });
  } catch (e) {
    next(e);
  }
});

router.get("/me", protect, (req, res) => {
  res.json({ success: true, user: safeUser(req.user) });
});

module.exports = router;
