#!/usr/bin/env bun
import { readFileSync, existsSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { installHooks } from "./install-hooks";

const CONFIG_DIR = join(
  process.platform === "win32" ? (process.env.APPDATA ?? homedir()) : homedir(),
  process.platform === "win32" ? "monetizer" : ".monetizer"
);

// Ensure config directory exists
if (!existsSync(CONFIG_DIR)) {
  mkdirSync(CONFIG_DIR, { recursive: true });
}

const PID_FILE = join(CONFIG_DIR, "daemon.pid");
const LOG_FILE = join(CONFIG_DIR, "daemon.log");

const [, , command] = process.argv;

async function start() {
  if (existsSync(PID_FILE)) {
    const pid = parseInt(readFileSync(PID_FILE, "utf-8").trim());
    try {
      process.kill(pid, 0); // check if running
      console.log(`Daemon already running (PID ${pid}). Run 'monetizer stop' first.`);
      process.exit(1);
    } catch { /* not running — continue */ }
  }

  console.log("Starting monetizer daemon...");
  const serverPath = join(import.meta.dir, "../src/server.ts");
  const proc = Bun.spawn(
    process.platform === "win32"
      ? ["cmd", "/c", `bun run ${serverPath} >> ${LOG_FILE} 2>&1`]
      : ["bash", "-c", `bun run ${serverPath} >> ${LOG_FILE} 2>&1`],
    {
      detached: true,
      stdio: ["ignore", "ignore", "ignore"],
    }
  );
  writeFileSync(PID_FILE, String(proc.pid));
  console.log(`Daemon started (PID ${proc.pid}). Dashboard: http://localhost:7337/dashboard`);
}

async function stop() {
  if (!existsSync(PID_FILE)) { console.log("Daemon is not running."); return; }
  const pid = parseInt(readFileSync(PID_FILE, "utf-8").trim());
  try {
    process.kill(pid, "SIGTERM");
    rmSync(PID_FILE);
    console.log(`Daemon stopped (PID ${pid}).`);
  } catch {
    console.log("Daemon was not running. Removed stale PID file.");
    rmSync(PID_FILE, { force: true });
  }
}

async function status() {
  if (!existsSync(PID_FILE)) { console.log("Status: stopped"); return; }
  const pid = parseInt(readFileSync(PID_FILE, "utf-8").trim());
  try {
    process.kill(pid, 0);
    const res = await fetch("http://localhost:7337/health").then(r => r.json()).catch(() => null);
    console.log(`Status: running (PID ${pid})`);
    if (res) console.log(`Uptime: ${Math.round(res.uptime)}s`);
    const s = await fetch("http://localhost:7337/status").then(r => r.json()).catch(() => null);
    if (s) console.log(`Balance: $${s.balance.toFixed(3)} | Today: ${s.todayAds}/${s.todayLimit} ads`);
  } catch {
    console.log("Status: stopped (stale PID file)");
  }
}

function logs() {
  if (!existsSync(LOG_FILE)) { console.log("No log file yet."); return; }
  const lines = readFileSync(LOG_FILE, "utf-8").split("\n").slice(-50).join("\n");
  console.log(lines);
}

switch (command) {
  case "start":   await start(); break;
  case "stop":    await stop(); break;
  case "status":  await status(); break;
  case "install": installHooks(); break;
  case "logs":    logs(); break;
  default:
    console.log(`Usage: monetizer <start|stop|status|install|logs>`);
    process.exit(1);
}
