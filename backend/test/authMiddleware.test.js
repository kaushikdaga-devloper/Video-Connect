const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { test } = require("node:test");
const { prisma } = require("../lib/prisma");
const authMiddleware = require("../middleware/authMiddleware");

test("auth middleware prefers a valid bearer token over a stale cookie", async (t) => {
  const previousSecret = process.env.JWT_SECRET;
  const secret = "test-jwt-secret";
  process.env.JWT_SECRET = secret;
  prisma.user.findUnique = async ({ where }) => ({
    id: where.id,
    username: "test-user",
    email: "test@example.com",
  });
  t.after(() => {
    delete prisma.user.findUnique;
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const req = {
    headers: { authorization: `Bearer ${jwt.sign({ userId: "user-1" }, secret)}` },
    cookies: { token: "stale-cookie-token" },
  };
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let nextCalled = false;

  await authMiddleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.user.id, "user-1");
  assert.equal(res.statusCode, 200);
});
