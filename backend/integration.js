require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn, spawnSync } = require("node:child_process");
const path = require("node:path");
const { createServer } = require("node:net");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const { io } = require("socket.io-client");

const prisma = new PrismaClient();
let testPrisma;

const allocatePort = async () => {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
};

const waitForServer = async (child, healthUrl, logs) => {
  const deadline = Date.now() + 30000;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Backend exited before becoming healthy.\n${logs.stderr}`);
    }

    try {
      const response = await fetch(healthUrl);
      if (response.ok) return;
    } catch (error) {
      // The child has not started listening yet.
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error(`Backend did not become healthy.\n${logs.stdout}\n${logs.stderr}`);
};

const requestJson = async (baseUrl, path, { method = "GET", token, body } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const responseText = await response.text();
  let data;
  try {
    data = JSON.parse(responseText);
  } catch (error) {
    throw new Error(
      `${method} ${path} returned non-JSON (${response.status}): ${responseText.slice(0, 300)}`,
    );
  }

  return { response, data };
};

const joinSignaling = (baseUrl, meetingId, meetingToken) => new Promise((resolve, reject) => {
  const socket = io(baseUrl, {
    autoConnect: false,
    reconnection: false,
    transports: ["websocket"],
    auth: { meetingToken },
  });

  const timeout = setTimeout(() => {
    socket.disconnect();
    reject(new Error("Timed out waiting for the signaling join."));
  }, 10000);

  socket.once("connect_error", (error) => {
    clearTimeout(timeout);
    socket.disconnect();
    reject(error);
  });

  socket.once("join_error", ({ message }) => {
    clearTimeout(timeout);
    socket.disconnect();
    reject(new Error(message));
  });

  socket.once("media_permissions", (permissions) => {
    clearTimeout(timeout);
    resolve({ socket, permissions });
  });

  socket.once("connect", () => {
    socket.emit("join_signaling", { meeting_id: meetingId, meetingToken });
  });

  socket.connect();
});

test("Supabase meeting lifecycle and authenticated Socket.IO joins", { timeout: 90000 }, async () => {
  assert.ok(process.env.DATABASE_URL, "DATABASE_URL is required for integration tests");
  assert.ok(process.env.JWT_SECRET, "JWT_SECRET is required for integration tests");
  assert.ok(process.env.LIVEKIT_API_KEY, "LiveKit credentials are required for integration tests");
  assert.ok(process.env.LIVEKIT_API_SECRET, "LiveKit credentials are required for integration tests");
  assert.ok(process.env.LIVEKIT_URL, "LiveKit URL is required for integration tests");

  const suffix = randomUUID().replace(/-/g, "");
  const schemaName = `it_${suffix.slice(0, 20)}`;
  const hostEmail = `integration-host-${suffix}@example.test`;
  const guestEmail = `integration-guest-${suffix}@example.test`;
  const usernames = [`ih_${suffix}`, `ig_${suffix}`];
  const passwords = ["IntegrationTest!Host7", "IntegrationTest!Guest7"];
  const createdSockets = [];
  let meetingId;
  let child;
  let childExit;
  let temporaryDatabaseUrl;
  let schemaCreated = false;
  let schemaReady = false;
  const logs = { stdout: "", stderr: "" };

  try {
    await prisma.$connect();
    temporaryDatabaseUrl = new URL(process.env.DATABASE_URL);
    temporaryDatabaseUrl.searchParams.set("schema", schemaName);

    await prisma.$executeRawUnsafe(`CREATE SCHEMA "${schemaName}"`);
    schemaCreated = true;

    const schemaPush = spawnSync(process.execPath, [
      path.join(__dirname, "node_modules", "prisma", "build", "index.js"),
      "db",
      "push",
      "--schema=./prisma/schema.prisma",
      "--skip-generate",
    ], {
      cwd: __dirname,
      env: { ...process.env, DATABASE_URL: temporaryDatabaseUrl.toString() },
      encoding: "utf8",
      timeout: 60000,
    });
    if (schemaPush.status !== 0) {
      throw new Error(`Unable to create the temporary test schema.\n${schemaPush.stdout}\n${schemaPush.stderr}`);
    }

    testPrisma = new PrismaClient({
      datasources: { db: { url: temporaryDatabaseUrl.toString() } },
    });
    await testPrisma.$connect();
    schemaReady = true;

    const port = await allocatePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    child = spawn(process.execPath, ["app.js"], {
      cwd: __dirname,
      env: {
        ...process.env,
        DATABASE_URL: temporaryDatabaseUrl.toString(),
        NODE_ENV: "test",
        PORT: String(port),
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    childExit = once(child, "exit");
    child.stdout.on("data", (chunk) => {
      logs.stdout = (logs.stdout + chunk.toString()).slice(-8000);
    });
    child.stderr.on("data", (chunk) => {
      logs.stderr = (logs.stderr + chunk.toString()).slice(-8000);
    });

    await waitForServer(child, `${baseUrl}/health`, logs);

    for (let index = 0; index < usernames.length; index += 1) {
      const { response } = await requestJson(baseUrl, "/register", {
        method: "POST",
        body: { username: usernames[index], email: index === 0 ? hostEmail : guestEmail, password: passwords[index] },
      });
      assert.equal(response.status, 201);
    }

    const hostLogin = await requestJson(baseUrl, "/login", {
      method: "POST",
      body: { email: hostEmail, password: passwords[0] },
    });
    assert.equal(hostLogin.response.status, 200);
    const hostAuthToken = hostLogin.data.token;

    const guestLogin = await requestJson(baseUrl, "/login", {
      method: "POST",
      body: { email: guestEmail, password: passwords[1] },
    });
    assert.equal(guestLogin.response.status, 200);

    const createdMeeting = await requestJson(baseUrl, "/meeting/create", {
      method: "POST",
      token: hostAuthToken,
      body: { meeting_title: "Integration lifecycle", join_policy: "open" },
    });
    assert.equal(createdMeeting.response.status, 201);
    meetingId = createdMeeting.data.meeting_id;

    const startedMeeting = await requestJson(baseUrl, `/meeting/${meetingId}/start`, {
      method: "POST",
      token: hostAuthToken,
    });
    assert.equal(startedMeeting.response.status, 200);
    assert.ok(startedMeeting.data.startedAt);

    const hostTicketResponse = await requestJson(baseUrl, `/meeting/${meetingId}/token`, {
      token: hostAuthToken,
    });
    assert.equal(hostTicketResponse.response.status, 200);
    assert.equal(hostTicketResponse.data.isHost, true);

    const hostSocket = await joinSignaling(baseUrl, meetingId, hostTicketResponse.data.meetingToken);
    createdSockets.push(hostSocket.socket);
    assert.equal(hostSocket.permissions.audio, true);
    assert.equal(hostSocket.permissions.video, true);

    const guestJoin = await requestJson(baseUrl, "/meeting/join", {
      method: "POST",
      token: guestLogin.data.token,
      body: { meeting_id: meetingId, guestName: "Integration guest" },
    });
    assert.equal(guestJoin.response.status, 200);
    assert.ok(guestJoin.data.participantId);
    assert.ok(guestJoin.data.meetingToken);

    const guestSocket = await joinSignaling(baseUrl, meetingId, guestJoin.data.meetingToken);
    createdSockets.push(guestSocket.socket);
    assert.equal(guestSocket.permissions.audio, true);
    assert.equal(guestSocket.permissions.video, true);
    assert.equal(guestSocket.permissions.screenShare, false);

    const participantList = await requestJson(baseUrl, `/meeting/${meetingId}/participants`, {
      token: hostAuthToken,
    });
    assert.equal(participantList.response.status, 200);
    assert.equal(participantList.data.count, 2);

    const endedMeeting = await requestJson(baseUrl, `/meeting/${meetingId}/end`, {
      method: "POST",
      token: hostAuthToken,
    });
    assert.equal(endedMeeting.response.status, 200);
    assert.equal(endedMeeting.data.meeting.meeting_status, "ended");
    assert.equal(endedMeeting.data.meeting.participant_count, 2);
    assert.ok(endedMeeting.data.meeting.duration_seconds >= 0);
  } finally {
    createdSockets.forEach((socket) => socket.disconnect());

    if (child && child.exitCode === null) {
      child.kill();
      await Promise.race([
        childExit,
        new Promise((resolve) => setTimeout(resolve, 5000)),
      ]);
    }

    try {
      if (schemaReady) {
        if (meetingId) {
          await testPrisma.meeting.deleteMany({ where: { meeting_id: meetingId } });
        }
        await testPrisma.user.deleteMany({ where: { email: { in: [hostEmail, guestEmail] } } });
      }
    } finally {
      await testPrisma?.$disconnect();
      if (schemaCreated) {
        await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
      }
      await prisma.$disconnect();
    }
  }
});