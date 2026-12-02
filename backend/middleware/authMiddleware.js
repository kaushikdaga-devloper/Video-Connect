const jwt = require("jsonwebtoken");
const { prisma } = require("../lib/prisma");

const authMiddleware = async (req, res, next) => {
	const authorization = req.headers.authorization;
	const token = req.cookies?.token || (
		authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null
	);

	if (!token) {
		return res.status(401).json({ message: "Authorization denied. No token provided." });
	}

	if (!process.env.JWT_SECRET) {
		return res.status(500).json({ message: "JWT_SECRET is not configured" });
	}

	try {
		const identity = jwt.verify(token, process.env.JWT_SECRET);
		if (!identity.userId) {
			return res.status(401).json({ message: "Token is not valid" });
		}

		const user = await prisma.user.findUnique({
			where: { id: identity.userId },
			select: { id: true, username: true, email: true },
		});

		if (!user) {
			return res.status(401).json({ message: "User not found" });
		}

		req.user = user;
		return next();
	} catch (error) {
		return res.status(401).json({ message: "Token is not valid" });
	}
};

module.exports = authMiddleware;
