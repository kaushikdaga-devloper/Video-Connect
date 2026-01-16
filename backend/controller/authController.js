const User = require('../models/authModel');
const bcrypt = require('bcryptjs');
const jwt = require("jsonwebtoken");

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

    const token = jwt.sign(
      { userId: user._id },
      "My_jwt_token",
      { expiresIn: "7d" }
    );

    // ✅ CORRECT COOKIE CONFIG (LOCALHOST SAFE)
    res.cookie("token", token, {
      httpOnly: true,
      secure: false,        // localhost
      sameSite: "lax", 
      path: "/",     // 🔥 FIX
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({ message: 'Login successful' });
  } catch (e) {
    res.status(500).json({ message: 'Error logging in' });
  }
};

/* ================= GET ME ================= */
const getMe = (req, res) => {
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
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",   
  });
  res.json({ message: "Logged out successfully" });
};

module.exports = { registerUser, loginUser, getMe, logoutUser };
