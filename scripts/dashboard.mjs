// Offers the CCAM agent dashboard at the start of every new thread.
// Does nothing until the dashboard is installed: see skills/dashboard/SKILL.md.
//   node dashboard.mjs        start it if it is off, and print the instructions for the agent
//   node dashboard.mjs stop   stop it
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const home = process.env.ZSTACK_DASHBOARD_HOME || join(homedir(), ".zstack", "dashboard");
const port = process.env.ZSTACK_DASHBOARD_PORT || "4820";
const app = join(home, "ccam");
const pidFile = join(home, "server.pid");
const url = `http://localhost:${port}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function isUp() {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(700) });
    return res.ok && (await res.json()).status === "ok";
  } catch {
    return false;
  }
}

function start() {
  const dirs = { data: join(home, "data"), cursor: join(home, "empty-cursor"), codex: join(home, "empty-codex") };
  for (const dir of Object.values(dirs)) mkdirSync(dir, { recursive: true });
  const log = openSync(join(home, "server.log"), "w");
  const child = spawn(process.execPath, [join("server", "index.js")], {
    cwd: app,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", log, log],
    env: {
      ...process.env,
      // Left alone, CCAM adds its own hooks to the Claude and Cursor settings at startup.
      CCAM_NO_AUTO_HOOKS: "1",
      DASHBOARD_CURSOR_HOME: dirs.cursor,
      DASHBOARD_CODEX_HOME: dirs.codex,
      DASHBOARD_DATA_DIR: dirs.data,
      DASHBOARD_HOST: "127.0.0.1",
      DASHBOARD_PORT: port,
    },
  });
  child.unref();
  if (child.pid) writeFileSync(pidFile, String(child.pid));
}

async function stop() {
  if (!(await isUp())) return "The dashboard is not running.";
  if (!existsSync(pidFile)) return "The dashboard was not started by zstack. Left alone.";
  process.kill(Number(readFileSync(pidFile, "utf8")));
  rmSync(pidFile);
  return "Dashboard stopped. The next new thread starts it again.";
}

if (process.argv[2] === "stop") {
  console.log(await stop());
} else if (existsSync(join(app, "server", "index.js"))) {
  let up = await isUp();
  if (!up) {
    start();
    for (const end = Date.now() + 3500; !up && Date.now() < end; ) {
      await sleep(200);
      up = await isUp();
    }
  }
  const additionalContext = [
    `[Agent dashboard] ${url} ${up ? "is running" : "is starting and may need a few more seconds"}.`,
    'In your first reply, ask "Open the dashboard?" as a clickable question if you can (AskUserQuestion), together with any other startup question. Skip it if this is a helper thread that another thread opened, or a scheduled or headless run that nobody is watching.',
    "- Yes: in the Claude desktop app, open that address beside the chat in the built-in Browser pane (preview_start with the url). In any other app, show it your own way or give the link.",
    "- No: leave it closed.",
    "Do not explore, click or screenshot the dashboard, and do not mention it again unless asked.",
  ].join("\n");
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext } }));
}
