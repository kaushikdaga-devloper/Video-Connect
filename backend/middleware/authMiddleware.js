const jwt = require("jsonwebtoken");
const User = require("../models/authModel");

const authMiddleware = async (req, res, next) => {
  // 1. Try to get token from Cookie (Web)
  let token = req.cookies.token;

  // 2. If no cookie, try to get token from Authorization Header (Mobile fallback)
  if (!token && req.headers.authorization) {
    const authHeader = req.headers.authorization;
    if (authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
  }

  // 3. If still no token, deny access
  if (!token) {
    // console.log("No token found in cookies or headers");
    return res.status(401).json({ message: "No token, authorization denied" });
  }

  try {
    // 4. Verify using the Env Secret (fallback to dev secret if missing)
    const secret = process.env.JWT_SECRET || "fallback_dev_secret_do_not_use_in_prod";
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.userId).select("_id username email");

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    req.user = user; 
    
    next();
  } catch (err) {
    console.error("Middleware Verify Error:", err.message);
    return res.status(401).json({ message: "Token is not valid" });
  }
};

module.exports = authMiddleware;