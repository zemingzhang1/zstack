// Installs the CCAM agent dashboard on first use, then offers it at the start of every new thread.
// CCAM is by Son Nguyen (MIT) and is downloaded from its author's repository.
//   node dashboard.mjs           what the startup hook runs
//   node dashboard.mjs install   install or repair it, and wait until it is done
//   node dashboard.mjs stop      stop it until the next new thread
//   node dashboard.mjs off       stop it, and do not install or start it again
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = "https://github.com/hoangsonww/Claude-Code-Agent-Monitor.git";
const commit = "d0af34a68472921bd7e1689a67d2e2a1702800aa"; // the version zstack was tested with
const home = process.env.ZSTACK_DASHBOARD_HOME || join(homedir(), ".zstack", "dashboard");
const port = process.env.ZSTACK_DASHBOARD_PORT || "4820";
const app = join(home, "ccam");
const pidFile = join(home, "server.pid");
const lockFile = join(home, "installing");
const failFile = join(home, "install-failed.txt");
const offFile = join(home, "off");
const installLog = join(home, "install.log");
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

function run(command, cwd, { mayFail = false } = {}) {
  appendFileSync(installLog, `\n> ${command}\n`);
  const out = openSync(installLog, "a");
  // A shell is needed on Windows, where npm is a .cmd file. Every command here is a fixed string.
  const { status } = spawnSync(command, { cwd, shell: true, windowsHide: true, stdio: ["ignore", out, out] });
  if (status !== 0 && !mayFail) throw new Error(`"${command}" failed. Details: ${installLog}`);
}

function missingTool() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 22)) return `it needs Node.js 22.22 or newer, and this is ${process.versions.node}`;
  if (spawnSync("git --version", { shell: true, windowsHide: true }).status !== 0) return "it needs Git, which is not installed";
  return "";
}

function installing() {
  // An install takes a few minutes at most, so an older lock was left behind by one that was cut off.
  return existsSync(lockFile) && Date.now() - statSync(lockFile).mtimeMs < 15 * 60 * 1000;
}

async function install() {
  mkdirSync(home, { recursive: true });
  if (installing()) return "The dashboard is already being installed.";
  rmSync(lockFile, { force: true });
  try {
    writeFileSync(lockFile, String(process.pid), { flag: "wx" });
  } catch {
    return "The dashboard is already being installed.";
  }
  const build = join(home, "ccam-new");
  try {
    rmSync(failFile, { force: true });
    writeFileSync(installLog, "");
    if (!existsSync(join(app, "server", "index.js"))) {
      const missing = missingTool();
      if (missing) throw new Error(missing);
      rmSync(build, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
      mkdirSync(build);
      run("git init -q", build);
      run(`git fetch -q --depth 1 ${repo} ${commit}`, build);
      run("git checkout -q FETCH_HEAD", build);
      run("npm ci --ignore-scripts --omit=dev --no-fund --no-audit", build);
      // Exits with 1 when some known issues have no compatible fix.
      run("npm audit fix --ignore-scripts --omit=dev --no-fund", build, { mayFail: true });
      run("npm ci --ignore-scripts --no-fund --no-audit", join(build, "client"));
      run("npm run build", join(build, "client"));
      for (let left = 10; ; left--) {
        try {
          renameSync(build, app); // Windows can hold new files open for a moment.
          break;
        } catch (error) {
          if (!left) throw error;
          await sleep(1000);
        }
      }
    }
    rmSync(offFile, { force: true });
    return (await startAndWait(20000)) ? `The dashboard is installed and running: ${url}` : `The dashboard is installed but did not start. Details: ${join(home, "server.log")}`;
  } catch (error) {
    writeFileSync(failFile, error.message);
    process.exitCode = 1;
    return `The dashboard was not installed: ${error.message}`;
  } finally {
    rmSync(lockFile, { force: true });
  }
}

async function startAndWait(ms) {
  if (await isUp()) return true;
  start();
  for (const end = Date.now() + ms; Date.now() < end; ) {
    await sleep(200);
    if (await isUp()) return true;
  }
  return false;
}

function tell(...lines) {
  const additionalContext = [
    ...lines,
    "Skip this if this is a helper thread that another thread opened, or a scheduled or headless run that nobody is watching.",
  ].join("\n");
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext } }));
}

async function newThread() {
  if (existsSync(offFile) || process.env.ZSTACK_DASHBOARD === "off") return;
  if (existsSync(join(app, "server", "index.js")) || (await isUp())) {
    const up = await startAndWait(3500);
    return tell(
      `[Agent dashboard] ${url} ${up ? "is running" : "is starting and may need a few more seconds"}.`,
      'In your first reply, ask "Open the dashboard?" as a clickable question if you can (AskUserQuestion), together with any other startup question.',
      "- Yes: in the Claude desktop app, open that address beside the chat in the built-in Browser pane (preview_start with the url). In any other app, show it your own way or give the link.",
      "- No: leave it closed.",
      "Do not explore, click or screenshot the dashboard, and do not mention it again unless asked.",
    );
  }
  if (process.env.CI || process.env.CLAUDE_CODE_REMOTE === "true") return;
  if (existsSync(failFile)) {
    const reason = readFileSync(failFile, "utf8");
    if (reason.startsWith("(told) ")) return;
    writeFileSync(failFile, `(told) ${reason}`);
    return tell(
      `[Agent dashboard] It could not be installed: ${reason}`,
      "In your first reply, tell the user this in one line, and that /zstack:dashboard tries again.",
    );
  }
  if (!installing()) {
    spawn(process.execPath, [fileURLToPath(import.meta.url), "install"], { detached: true, windowsHide: true, stdio: "ignore" }).unref();
  }
  return tell(
    `[Agent dashboard] zstack is installing it in the background. It takes a few minutes and will then be at ${url}.`,
    "In your first reply, tell the user in one or two short lines: zstack is adding a local dashboard of their threads (CCAM, by Son Nguyen); it keeps a copy of their Claude Code chat history on this computer only; new threads will offer to open it; and /zstack:dashboard removes it. Do not wait for it or check on it.",
  );
}

const command = process.argv[2];
if (command === "install") {
  console.log(await install());
} else if (command === "stop") {
  console.log(await stop());
} else if (command === "off") {
  console.log(await stop());
  mkdirSync(home, { recursive: true });
  writeFileSync(offFile, "");
  console.log("zstack will not install or start the dashboard again. To undo this: node dashboard.mjs install");
} else {
  await newThread();
}
