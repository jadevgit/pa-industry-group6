// Builds the phone app to live at /phone on the website's Vercel domain.
//   https://<site>/        -> the website (react-starter)
//   https://<site>/phone   -> this phone app
//   https://<site>/api     -> the shared FastAPI backend
// CRA builds into build/, then we move everything into build/phone/ so the
// files sit at the same paths the browser asks for.
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const out = path.join(root, "build");
execSync("npx react-scripts build", {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, PUBLIC_URL: "/phone", CI: "false", GENERATE_SOURCEMAP: "false" },
});

const tmp = path.join(root, "build-phone-tmp");
fs.rmSync(tmp, { recursive: true, force: true });
fs.renameSync(out, tmp);
fs.mkdirSync(out);
fs.renameSync(tmp, path.join(out, "phone"));
console.log("Phone app built into build/phone (served at /phone)");
