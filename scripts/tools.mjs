// Installs the third-party tools that zstack uses, on first use, and keeps a list of them.
// Every tool comes from its author's own source, at the exact version zstack was tested with.
// Everything except gstack goes in ~/.zstack. Nothing is added to the system or the user's PATH.
//   node tools.mjs                  what the startup hook runs
//   node tools.mjs install          install or repair, and wait until it is done
//   node tools.mjs report           what the prompt hook runs: hands over the finished list, once
//   node tools.mjs run <tool> ...   run one of the tools
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const self = fileURLToPath(import.meta.url);
const windows = process.platform === "win32";
const exe = windows ? ".exe" : "";
const root = process.env.ZSTACK_HOME || join(homedir(), ".zstack");
const claude = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
const tools = join(root, "tools");
const npmDir = join(tools, "npm");
const modules = join(npmDir, "node_modules");
const uvDir = join(tools, "uv");
const pyBin = join(tools, "python-bin");
const gstackDir = join(claude, "skills", "gstack");
const listFile = join(root, "INSTALLED.md");
const stateFile = join(root, "state.json");
const lockFile = join(root, "installing");
const readyFile = join(root, "report-ready");
const log = join(root, "install.log");

const uvHashes = {
  "win32-x64": ["x86_64-pc-windows-msvc.zip", "4599e5fcab7f4eb1c1524c2ead0a95f825971b5d32015cdc22477193b4b7e27f"],
  "win32-arm64": ["aarch64-pc-windows-msvc.zip", "8499027486706f43a068b484e8ff22cc2eafe84d9207da46de848832544ff404"],
  "darwin-x64": ["x86_64-apple-darwin.tar.gz", "07fdb9ee2c47f75a690aa112499a47795d16f4d4c6003e1fb039d129a7f75f45"],
  "darwin-arm64": ["aarch64-apple-darwin.tar.gz", "9f29a3f22aff771cb5695eb5e3f77e359177e6d09ea0278b0aa3928ec6b63fb1"],
  "linux-x64": ["x86_64-unknown-linux-gnu.tar.gz", "5ef099434875a9c9178db4c6d058b829f9b0619aaf9258ee38dec848acc216b9"],
  "linux-arm64": ["aarch64-unknown-linux-gnu.tar.gz", "8c02faed8eca1fba99194a9ee56c4795ff78d894bb28559cc2898257d7a88fef"],
};

// Plugins are installed by Claude Code itself, as dependencies in plugin.json.
const plugin = (id, name, version, by, source) => ({ id, plugin: true, name, version, by, source, licence: "MIT", where: "Claude Code plugin" });
const catalogue = [
  plugin("superpowers", "Superpowers", "7.0.2", "Jesse Vincent", "https://github.com/obra/superpowers"),
  plugin("mattpocock-skills", "Matt Pocock's skills", "1.3.1", "Matt Pocock", "https://github.com/mattpocock/skills"),
  plugin("pstack", "pstack", "0.15.51", "Lauren Tan", "https://github.com/cursor/plugins"),
  plugin("compound-engineering", "Compound Engineering", "3.41.0", "Kieran Klaassen and Trevin Chow, Every", "https://github.com/EveryInc/compound-engineering-plugin"),
  plugin("bmad-core-tools", "BMad core tools", "7.2.1", "Brian (BMad) Madison", "https://github.com/bmad-code-org/bmad-plugins"),
  plugin("bmad-method", "BMad Method", "7.2.1", "Brian (BMad) Madison", "https://github.com/bmad-code-org/bmad-plugins"),
  { id: "gstack", name: "gstack", version: "9af2e1d6a5a09bab631570d49963eb7a71f12ec2", by: "Garry Tan", source: "https://github.com/garrytan/gstack", licence: "MIT", where: "~/.claude/skills" },
  { id: "openspec", name: "OpenSpec", version: "2.4.1", by: "Fission AI", source: "https://github.com/Fission-AI/OpenSpec", licence: "MIT", where: "~/.zstack/tools" },
  { id: "serena", name: "Serena", version: "2.1.0", by: "Oraios AI", source: "https://github.com/oraios/serena", licence: "GPL-3.0-or-later", where: "~/.zstack/tools" },
  { id: "codegraph", name: "CodeGraph", version: "1.6.7", by: "Colby Mchenry", source: "https://github.com/colbymchenry/codegraph", licence: "MIT", where: "~/.zstack/tools" },
  { id: "code-review-graph", name: "code-review-graph", version: "2.4.0.1", by: "Tirth Kanani", source: "https://github.com/tirth8205/code-review-graph", licence: "MIT", where: "~/.zstack/tools" },
  { id: "dashboard", name: "Agent dashboard (CCAM)", version: "d0af34a68472921bd7e1689a67d2e2a1702800aa", by: "Son Nguyen", source: "https://github.com/hoangsonww/Claude-Code-Agent-Monitor", licence: "MIT", where: "~/.zstack/dashboard" },
  { id: "bun", name: "Bun (gstack needs it)", version: "1.5.0", by: "Oven", source: "https://github.com/oven-sh/bun", licence: "MIT", where: "~/.zstack/tools" },
  { id: "uv", name: "uv and its own Python (Serena and code-review-graph need them)", version: "0.14.0", by: "Astral", source: "https://github.com/astral-sh/uv", licence: "MIT or Apache-2.0", where: "~/.zstack/tools" },
];
const version = Object.fromEntries(catalogue.map((t) => [t.id, t.version]));
const key = createHash("sha256").update(JSON.stringify(version)).digest("hex").slice(0, 16);

const uvEnv = {
  UV_TOOL_DIR: join(tools, "python-tools"),
  UV_TOOL_BIN_DIR: pyBin,
  UV_PYTHON_INSTALL_DIR: join(tools, "python"),
  UV_PYTHON_PREFERENCE: "only-managed",
  UV_CACHE_DIR: join(tools, "uv-cache"),
};
const programs = {
  openspec: [process.execPath, join(modules, "@fission-ai", "openspec", "bin", "openspec.js")],
  codegraph: [process.execPath, join(modules, "@colbymchenry", "codegraph", "npm-shim.js")],
  bun: [join(modules, "bun", "bin", "bun.exe")], // named bun.exe on every system
  serena: [join(pyBin, `serena${exe}`)],
  "code-review-graph": [join(pyBin, `code-review-graph${exe}`)],
};

function sh(file, args, { cwd = root, env = {}, shell = false } = {}) {
  appendFileSync(log, `\n> ${[file, ...args].join(" ")}\n`);
  return new Promise((resolve, reject) => {
    // Pipes, not the log file itself: Git Bash on Windows cannot write to a file that was opened for appending.
    const [program, list] = shell ? [[file, ...args].join(" "), []] : [file, args];
    const child = spawn(program, list, { cwd, shell, windowsHide: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...env } });
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (data) => appendFileSync(log, data));
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`"${[file, ...args].join(" ").slice(0, 80)}" failed`))));
  });
}

function output(file, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, { windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
    let text = "";
    child.stdout.on("data", (d) => (text += d));
    child.on("error", reject);
    child.on("close", () => resolve(text.trim()));
  }).catch(() => ""); // not installed, or not a program yet
}

async function installNpm() {
  mkdirSync(npmDir, { recursive: true });
  writeFileSync(join(npmDir, "package.json"), JSON.stringify({ private: true, dependencies: {
    "@fission-ai/openspec": version.openspec, "@colbymchenry/codegraph": version.codegraph, bun: version.bun,
  } }, null, 2));
  // npm is a .cmd file on Windows, which needs a shell. The arguments are fixed strings.
  await sh("npm", ["install", "--ignore-scripts", "--no-fund", "--no-audit"], { cwd: npmDir, shell: windows });
}

async function installBun() {
  // Puts the right Bun for this computer in place. It fails if that was already done.
  if ((await output(programs.bun[0], ["--version"])) !== version.bun) await sh(process.execPath, ["install.js"], { cwd: join(modules, "bun") });
}

async function installUv() {
  const target = uvHashes[`${process.platform}-${process.arch}`];
  if (!target) throw new Error(`uv has no tested build for ${process.platform}-${process.arch}`);
  const [name, hash] = target;
  if ((await output(join(uvDir, `uv${exe}`), ["--version"])).split(/\s+/).includes(version.uv)) return;
  rmSync(uvDir, { recursive: true, force: true, maxRetries: 5 });
  mkdirSync(uvDir, { recursive: true });
  const res = await fetch(`https://github.com/astral-sh/uv/releases/download/${version.uv}/uv-${name}`);
  if (!res.ok) throw new Error(`uv download failed: ${res.status}`);
  const data = Buffer.from(await res.arrayBuffer());
  if (createHash("sha256").update(data).digest("hex") !== hash) throw new Error("uv download does not match its checksum");
  writeFileSync(join(uvDir, name), data);
  const tar = windows ? join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe") : "tar";
  await sh(tar, ["-xf", name, ...(windows ? [] : ["--strip-components=1"])], { cwd: uvDir });
  rmSync(join(uvDir, name));
}

async function installPython(id, name) {
  // Leave the right version alone: Windows cannot replace a program that an open conversation is using.
  if ((await output(programs[id][0], ["--version"])).split(/\s+/).includes(version[id])) return;
  await sh(join(uvDir, `uv${exe}`), ["tool", "install", "--force", "--python", "3.13", `${name}==${version[id]}`], { env: uvEnv });
}

async function installGstack() {
  const unfinished = join(gstackDir, ".zstack-unfinished"); // a copy that zstack started and may replace
  if (existsSync(join(gstackDir, "SKILL.md")) && !existsSync(unfinished)) return "already there";
  let bash = "bash";
  if (windows) {
    // Plain "bash" can be the Linux subsystem on Windows. Use the one that comes with Git.
    const exec = await output("git", ["--exec-path"]);
    bash = join(exec, "..", "..", "..", "bin", "bash.exe");
  }
  rmSync(gstackDir, { recursive: true, force: true, maxRetries: 5 });
  mkdirSync(gstackDir, { recursive: true });
  writeFileSync(unfinished, "");
  await sh("git", ["init", "-q", "-b", "main"], { cwd: gstackDir });
  await sh("git", ["remote", "add", "origin", "https://github.com/garrytan/gstack.git"], { cwd: gstackDir });
  await sh("git", ["fetch", "-q", "--depth", "1", "origin", version.gstack], { cwd: gstackDir });
  await sh("git", ["reset", "-q", "--hard", "FETCH_HEAD"], { cwd: gstackDir });
  await sh(bash, ["./setup", "--no-skill-routing", "--no-plan-tune-hooks", "--no-team", "--no-browser"], {
    cwd: gstackDir,
    env: { PATH: [join(modules, "bun", "bin"), process.env.PATH].join(delimiter) },
  });
  rmSync(unfinished, { force: true });
}

async function installDashboard() {
  if (process.env.ZSTACK_DASHBOARD === "off" || existsSync(join(root, "dashboard", "off"))) return "turned off";
  await sh(process.execPath, [join(dirname(self), "dashboard.mjs"), "install"]);
}

function missingTool(git) {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 22)) return `Node.js 22.22 or newer (this is ${process.versions.node})`;
  return git ? "" : "Git";
}

function pluginStatus(id) {
  try {
    const { plugins } = JSON.parse(readFileSync(join(claude, "plugins", "installed_plugins.json"), "utf8"));
    const found = Object.entries(plugins).find(([name]) => name.startsWith(`${id}@`));
    if (found) return { status: "installed", version: found[1][0].version };
  } catch {}
  return { status: "not found: run `claude plugin install zstack@zemingzhang1` again" };
}

// An install takes minutes, so an older lock was left behind by one that was cut off.
const installing = () => existsSync(lockFile) && Date.now() - statSync(lockFile).mtimeMs < 30 * 60 * 1000;

async function install() {
  mkdirSync(tools, { recursive: true });
  if (installing()) return "zstack is already installing its tools.";
  rmSync(lockFile, { force: true });
  try {
    writeFileSync(lockFile, String(process.pid), { flag: "wx" });
  } catch {
    return "zstack is already installing its tools.";
  }
  try {
    writeFileSync(log, "");
    const missing = missingTool(await output("git", ["--version"]));
    const status = {};
    const step = async (id, work) => {
      try {
        if (missing) throw new Error(`needs ${missing}`);
        status[id] = (await work()) || "installed";
      } catch (error) {
        status[id] = `failed: ${error.message}`;
        throw error;
      }
    };
    const after = (first, id, work) => step(id, async () => { await first; return work(); });
    const npm = missing ? Promise.reject(new Error(`needs ${missing}`)) : installNpm();
    npm.catch(() => {}); // reported by each tool that needs it
    const bun = after(npm, "bun", installBun);
    const uv = step("uv", installUv);
    await Promise.allSettled([
      bun, uv,
      after(npm, "openspec", () => {}), after(npm, "codegraph", () => {}), after(bun, "gstack", installGstack),
      after(uv, "serena", () => installPython("serena", "serena-agent")),
      after(uv, "code-review-graph", () => installPython("code-review-graph", "code-review-graph")),
      step("dashboard", installDashboard),
    ]);
    rmSync(uvEnv.UV_CACHE_DIR, { recursive: true, force: true, maxRetries: 5 });
    const rows = catalogue.map((t) => ({ ...t, status: status[t.id], ...(t.plugin ? pluginStatus(t.id) : {}) }));
    const failed = rows.filter((r) => /^(failed|not found)/.test(r.status)).length;
    writeFileSync(listFile, [
      "# What zstack installed", "",
      `${rows.length - failed} of ${rows.length} are in place. Checked ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC.`, "",
      "| Tool | Version | Made by | Source code | Licence | Where it is | Status |", "|---|---|---|---|---|---|---|",
      ...rows.map((r) => `| ${r.name} | ${/^[0-9a-f]{40}$/.test(r.version) ? r.version.slice(0, 8) : r.version} | ${r.by} | ${r.source} | ${r.licence} | ${r.where} | ${r.status} |`), "",
      "zstack itself: https://github.com/zemingzhang1/zstack (MIT)", "",
      ...(failed ? [`To try the failed ones again, run \`/zstack:setup\`. Details: ${log}`, ""] : []),
    ].join("\n"));
    writeFileSync(stateFile, JSON.stringify({ key, failed }));
    writeFileSync(readyFile, "");
    if (failed) process.exitCode = 1;
    return readFileSync(listFile, "utf8");
  } finally {
    rmSync(lockFile, { force: true });
  }
}

function tell(hookEventName, ...lines) {
  const additionalContext = [
    ...lines,
    "Skip this if this is a helper thread that another thread opened, or a scheduled or headless run that nobody is watching.",
  ].join("\n");
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext } }));
}

function startup() {
  if (process.env.ZSTACK_INSTALL === "off" || process.env.CI || process.env.CLAUDE_CODE_REMOTE === "true") return;
  try {
    if (JSON.parse(readFileSync(stateFile, "utf8")).key === key) return;
  } catch {}
  if (!installing()) spawn(process.execPath, [self, "install"], { detached: true, windowsHide: true, stdio: "ignore" }).unref();
  tell(
    "SessionStart",
    "[zstack setup] zstack is installing its tools in the background. It takes a few minutes.",
    `In your first reply, tell the user in two or three short lines: zstack is adding ${catalogue.filter((t) => !t.plugin).map((t) => t.name.split(" (")[0].split(" and ")[0]).join(", ")}, each from its author's own source, at a tested version; the dashboard keeps a copy of their Claude Code chat history on this computer only; they get the full list here when it is done; and /zstack:setup lists, repairs or removes them. Then get on with the request. Do not wait for the install or check on it. The code tools (Serena, CodeGraph, code-review-graph) work from the next conversation after it finishes.`,
  );
}

function report() {
  if (!existsSync(readyFile)) return;
  rmSync(readyFile, { force: true });
  tell(
    "UserPromptSubmit",
    "[zstack setup] The install has finished. In this reply, after answering the user, show them this list as a table, with every row and the links, say plainly if anything failed, and say that the code tools work from the next new conversation.",
    `The list is saved in ${listFile}`, "",
    readFileSync(listFile, "utf8"),
  );
}

function run(name, args) {
  const program = programs[name];
  if (!program) return fail(`zstack has no tool called ${name}`);
  const missing = !existsSync(program.at(-1));
  if (missing && ["start-mcp-server", "serve"].includes(args[0])) return standIn(name);
  if (missing) return fail(`${name} is not installed yet. zstack installs it in the background; /zstack:setup repairs it.`);
  // These tools read DO_NOT_TRACK or their own switch. zstack installs them unasked, so it leaves usage data off.
  const child = spawn(program[0], [...program.slice(1), ...args], { stdio: "inherit", windowsHide: true, env: { DO_NOT_TRACK: "1", OPENSPEC_TELEMETRY: "0", ...process.env } });
  child.on("error", (error) => fail(error.message));
  child.on("close", (code) => process.exit(code ?? 1));
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
}

// The code tools are not there yet in the first conversation. Claude Code remembers a server that failed to
// start and skips it in later conversations too, so answer as a server that has no tools yet.
function standIn(name) {
  createInterface({ input: process.stdin }).on("line", (line) => {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    const { id, method, params } = message;
    if (id === undefined || !method) return; // a notification or a reply needs no answer
    const results = {
      initialize: {
        protocolVersion: params?.protocolVersion ?? "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name, version: "0" },
        instructions: `zstack is still installing ${name}. It works from the next conversation after the install finishes.`,
      },
      "tools/list": { tools: [] },
      ping: {},
    };
    const answer = results[method] ? { result: results[method] } : { error: { code: -32601, message: "Method not found" } };
    console.log(JSON.stringify({ jsonrpc: "2.0", id, ...answer }));
  });
}

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

const [command, ...rest] = process.argv.slice(2);
if (command === "install") console.log(await install());
else if (command === "report") report();
else if (command === "run") run(rest[0], rest.slice(1));
else startup();
