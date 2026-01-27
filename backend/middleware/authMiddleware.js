const jwt = require("jsonwebtoken");
const User = require("../models/authModel");

const authMiddleware = async (req, res, next) => {
  let token = req.cookies.token;

  // 🔥 If no cookie, check the Authorization header
  if (!token && req.headers.authorization) {
    const authHeader = req.headers.authorization;
    if (authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Authorization denied. No token provided." });
  }

  try {
    const secret = process.env.JWT_SECRET || "fallback_dev_secret_do_not_use_in_prod";
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.userId).select("_id username email");
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token is not valid" });
  }
};

module.exports = authMiddleware;