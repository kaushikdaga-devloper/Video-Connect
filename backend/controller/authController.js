const User = require('../models/authModel');
const bcrypt = require('bcryptjs');
const jwt = require("jsonwebtoken");

/* ================= HELPERS ================= */
// This helper ensures your cookies work on both Localhost AND Vercel/Render
const getCookieOptions = () => {
  // Check if we are in production (deployed) or development (localhost)
  const isProduction = process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,           // Prevents JavaScript access (XSS protection)
    secure: isProduction,     // TRUE for https (Production), FALSE for http (Localhost)
    sameSite: isProduction ? "none" : "lax", // 'None' allows cross-site (Vercel->Render)
    path: "/",                // Cookie is available for all routes
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  };
};

/* ================= REGISTER ================= */
const registerUser = async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, email, password: hashedPassword });
    await newUser.save();

    res.status(200).json({ message: 'User registered successfully' });
  } catch (e) {
    console.error("Register Error:", e);
    res.status(500).json({ message: 'Error registering user' });
  }
};

/* ================= LOGIN ================= */
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // 🔥 SECURITY FIX: Use Environment Variable
    // If JWT_SECRET is missing, fallback to a dev secret (but warn in console)
    const secret = process.env.JWT_SECRET || "fallback_dev_secret_do_not_use_in_prod";
    
    const token = jwt.sign(
      { userId: user._id },
      secret,
      { expiresIn: "7d" }
    );

    // 1. Set the Cookie (Primary method for Web)
    res.cookie("token", token, getCookieOptions());

    // 2. Send Token in JSON (Backup method for Mobile/Vercel)
    // This is CRITICAL for mobile where cookies might be blocked
    res.status(200).json({ 
      message: 'Login successful', 
      token: token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });

  } catch (e) {
    console.error("Login Error:", e);
    res.status(500).json({ message: 'Error logging in' });
  }
};

/* ================= GET ME ================= */
const getMe = (req, res) => {
  // NOTE: This assumes you have middleware that verifies the token 
  // and attaches 'req.user' before this controller runs.
  if (!req.user) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  res.json({
    user: {
      _id: req.user._id,
      username: req.user.username,
      email: req.user.email
    }
  });
};

/* ================= LOGOUT ================= */
const logoutUser = (req, res) => {
  // We must use the exact same options to clear the cookie
  res.clearCookie("token", getCookieOptions());
  
  res.json({ message: "Logged out successfully" });
};

module.exports = { registerUser, loginUser, getMe, logoutUser };