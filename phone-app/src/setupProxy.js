// =====================================================================
// SHARED DEMO DATA (runs inside "npm start" on the laptop)
//
// Every phone and browser that opens the app from this laptop
// (e.g. http://192.168.x.x:3000 on the same Wi-Fi) reads and writes the
// SAME demo data here, so Ada Group Chat, pen pals, bans etc. are shared.
//
// Saved to react-starter/demo-db.json so it survives a restart.
// Delete that file (or use Settings > Developer mode > Reset demo data)
// to start fresh.
// =====================================================================
const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "..", "demo-db.json");

let state = { version: 0, db: null };
try {
  state = JSON.parse(fs.readFileSync(FILE, "utf8"));
} catch {
  // first run: no file yet
}

let writeTimer = null;
const persist = () => {
  clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    fs.writeFile(FILE, JSON.stringify(state), () => {});
  }, 300);
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 25 * 1024 * 1024) reject(new Error("too big"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });

module.exports = function setup(app) {
  app.get("/__ada-demo-db", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json(state);
  });

  // Save: only if nobody else saved in the meantime (otherwise 409 -> the app retries)
  app.put("/__ada-demo-db", async (req, res) => {
    try {
      const body = JSON.parse(await readBody(req));
      if (!body.force && body.baseVersion !== state.version) {
        res.status(409).json({ version: state.version });
        return;
      }
      state = { version: state.version + 1, db: body.db };
      persist();
      res.json({ version: state.version });
    } catch (e) {
      res.status(400).json({ error: String(e.message || e) });
    }
  });
};
