import "dotenv/config";
import http from "node:http";
import postgres from "postgres";
import { WebSocketServer } from "ws";

const PORT = Number(process.env.WS_PORT ?? 3001);
const STATUSES = ["planning", "active", "on_hold", "completed", "archived"];
const sql = process.env.DATABASE_URL
  ? postgres(process.env.DATABASE_URL, { max: 3 })
  : null;

function isStatus(value) {
  return typeof value === "string" && STATUSES.includes(value);
}

function normalizeProgress(value) {
  return typeof value === "number"
    ? Math.min(100, Math.max(0, Math.round(value)))
    : 0;
}

function broadcastProjectChange(update) {
  if (!update || typeof update.projectId !== "string") return;
  if (!isStatus(update.status)) return;

  const progress = normalizeProgress(update.progress);
  const updatedAt =
    typeof update.updatedAt === "string"
      ? update.updatedAt
      : new Date().toISOString();

  for (const socket of wss.clients) {
    if (socket.readyState !== 1) continue;

    const current = socket.subscriptions.get(update.projectId);
    if (!current) continue;
    if (current.status === update.status && current.progress === progress) {
      continue;
    }

    socket.subscriptions.set(update.projectId, {
      status: update.status,
      progress,
    });

    socket.send(
      JSON.stringify({
        type: "project.status.updated",
        projectId: update.projectId,
        status: update.status,
        progress,
        updatedAt,
        source: "websocket",
      }),
    );
  }
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/broadcast") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        broadcastProjectChange(data);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Invalid payload" }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server });

async function syncFromDatabase() {
  if (!sql) return;

  const projectIds = new Set();
  for (const socket of wss.clients) {
    if (socket.readyState !== 1) continue;
    for (const id of socket.subscriptions.keys()) {
      projectIds.add(id);
    }
  }

  if (projectIds.size === 0) return;

  try {
    const rows = await sql`
      SELECT id, status, progress, updated_at
      FROM project
      WHERE id = ANY(${[...projectIds]}::uuid[])
    `;

    for (const row of rows) {
      broadcastProjectChange({
        projectId: row.id,
        status: row.status,
        progress: row.progress,
        updatedAt:
          row.updated_at instanceof Date
            ? row.updated_at.toISOString()
            : new Date().toISOString(),
      });
    }
  } catch (err) {
    console.error("Failed to sync projects from database:", err);
  }
}

wss.on("connection", (socket) => {
  socket.subscriptions = new Map();
  socket.send(JSON.stringify({ type: "connected" }));

  socket.on("message", (raw) => {
    try {
      const message = JSON.parse(raw.toString());

      if (message.type !== "subscribe" || !Array.isArray(message.projects)) {
        return;
      }

      for (const project of message.projects) {
        if (!project || typeof project.id !== "string") continue;

        socket.subscriptions.set(project.id, {
          status: isStatus(project.status) ? project.status : "planning",
          progress: normalizeProgress(project.progress),
        });
      }

      void syncFromDatabase();
    } catch {
      return;
    }
  });

  socket.on("close", () => {
    socket.subscriptions.clear();
  });
});

setInterval(() => {
  void syncFromDatabase();
}, 3000);

server.listen(PORT, () => {
  console.log(`Project WebSocket server listening on ws://localhost:${PORT}`);
});
