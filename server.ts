import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);
const DB_FILE = path.join(process.cwd(), "db.json");

// Middleware to parse JSON with large limits (for base64 avatar uploads)
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

// Helper to read database state from db.json
function readDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Error reading db.json, returning empty structure:", error);
  }
  return { users: [], matches: [], predictions: [], config: {}, announcements: [] };
}

// Helper to write database state to db.json
function writeDb(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing to db.json:", error);
  }
}

// API Endpoints

// 1. Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", mode: "json-db" });
});

// 2. Users CRUD
app.get("/api/users", (req, res) => {
  const db = readDb();
  res.json(db.users || []);
});

app.post("/api/users", (req, res) => {
  const newUser = req.body;
  if (!newUser || !newUser.id) {
    return res.status(400).json({ error: "Datos de usuario inválidos" });
  }
  const db = readDb();
  db.users = db.users || [];
  const idx = db.users.findIndex((u: any) => u.id === newUser.id);
  if (idx > -1) {
    db.users[idx] = { ...db.users[idx], ...newUser };
  } else {
    db.users.push(newUser);
  }
  writeDb(db);
  res.json({ success: true, user: newUser });
});

// 3. Matches CRUD
app.get("/api/matches", (req, res) => {
  const db = readDb();
  res.json(db.matches || []);
});

app.post("/api/matches", (req, res) => {
  const newMatch = req.body;
  if (!newMatch || !newMatch.id) {
    return res.status(400).json({ error: "Datos del partido inválidos" });
  }
  const db = readDb();
  db.matches = db.matches || [];
  const idx = db.matches.findIndex((m: any) => m.id === newMatch.id);
  if (idx > -1) {
    db.matches[idx] = { ...db.matches[idx], ...newMatch };
  } else {
    db.matches.push(newMatch);
  }
  writeDb(db);
  res.json({ success: true, match: newMatch });
});

app.delete("/api/matches/:id", (req, res) => {
  const matchId = req.params.id;
  const db = readDb();
  db.matches = db.matches || [];
  db.matches = db.matches.filter((m: any) => m.id !== matchId);
  writeDb(db);
  res.json({ success: true });
});

// 4. Predictions CRUD
app.get("/api/predictions", (req, res) => {
  const db = readDb();
  res.json(db.predictions || []);
});

app.post("/api/predictions", (req, res) => {
  const newPrediction = req.body;
  if (!newPrediction || !newPrediction.id) {
    return res.status(400).json({ error: "Datos de la predicción inválidos" });
  }
  const db = readDb();
  db.predictions = db.predictions || [];
  const idx = db.predictions.findIndex((p: any) => p.id === newPrediction.id);
  if (idx > -1) {
    db.predictions[idx] = { ...db.predictions[idx], ...newPrediction };
  } else {
    db.predictions.push(newPrediction);
  }
  writeDb(db);
  res.json({ success: true, prediction: newPrediction });
});

app.delete("/api/predictions/:id", (req, res) => {
  const predictionId = req.params.id;
  const db = readDb();
  db.predictions = db.predictions || [];
  db.predictions = db.predictions.filter((p: any) => p.id !== predictionId);
  writeDb(db);
  res.json({ success: true });
});

// 5. Config CRUD
app.get("/api/config", (req, res) => {
  const db = readDb();
  res.json(db.config || {});
});

app.post("/api/config", (req, res) => {
  const newConfig = req.body;
  const db = readDb();
  db.config = { ...db.config, ...newConfig };
  writeDb(db);
  res.json({ success: true, config: db.config });
});

// 6. Announcements CRUD
app.get("/api/announcements", (req, res) => {
  const db = readDb();
  res.json(db.announcements || []);
});

app.post("/api/announcements", (req, res) => {
  const newAnn = req.body;
  if (!newAnn || !newAnn.id) {
    return res.status(400).json({ error: "Datos del anuncio inválidos" });
  }
  const db = readDb();
  db.announcements = db.announcements || [];
  const idx = db.announcements.findIndex((a: any) => a.id === newAnn.id);
  if (idx > -1) {
    db.announcements[idx] = { ...db.announcements[idx], ...newAnn };
  } else {
    db.announcements.push(newAnn);
  }
  writeDb(db);
  res.json({ success: true, announcement: newAnn });
});

// 7. Full Import / Export
app.get("/api/sync", (req, res) => {
  const db = readDb();
  res.json(db);
});

app.post("/api/sync", (req, res) => {
  const incoming = req.body;
  if (!incoming || typeof incoming !== "object") {
    return res.status(400).json({ error: "Formato de sincronización inválido" });
  }
  const db = readDb();
  if (incoming.users && Array.isArray(incoming.users)) db.users = incoming.users;
  if (incoming.matches && Array.isArray(incoming.matches)) db.matches = incoming.matches;
  if (incoming.predictions && Array.isArray(incoming.predictions)) db.predictions = incoming.predictions;
  if (incoming.config && typeof incoming.config === "object") db.config = incoming.config;
  if (incoming.announcements && Array.isArray(incoming.announcements)) db.announcements = incoming.announcements;
  
  writeDb(db);
  res.json({ success: true });
});


// Mounting Vite Middleware or Serving Production Build
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve index.html for any frontend client-side routing
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
