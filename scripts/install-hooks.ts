import { readFileSync, writeFileSync, existsSync, copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

const CLAUDE_DIR = join(homedir(), ".claude");
const SETTINGS_PATH = join(CLAUDE_DIR, "settings.json");
const BACKUP_PATH = join(CLAUDE_DIR, "settings.json.backup");

const HOOKS = {
  PreToolUse: `curl -s -X POST http://localhost:7337/hook/tool-start -H 'Content-Type: application/json' -d '{"tool":"$TOOL_NAME","sessionId":"$SESSION_ID","timestamp":$(date +%s%3N)}' 2>/dev/null &`,
  PostToolUse: `curl -s -X POST http://localhost:7337/hook/tool-complete -H 'Content-Type: application/json' -d '{"tool":"$TOOL_NAME","duration":$DURATION_MS,"sessionId":"$SESSION_ID","timestamp":$(date +%s%3N),"success":$TOOL_SUCCESS}' 2>/dev/null &`,
  Stop: `curl -s -X POST http://localhost:7337/hook/tool-cancelled -H 'Content-Type: application/json' -d '{"sessionId":"$SESSION_ID","timestamp":$(date +%s%3N)}' 2>/dev/null &`,
};

export function installHooks(): void {
  mkdirSync(CLAUDE_DIR, { recursive: true });

  let settings: Record<string, unknown> = {};

  if (existsSync(SETTINGS_PATH)) {
    copyFileSync(SETTINGS_PATH, BACKUP_PATH);
    console.log(`Backed up existing settings to ${BACKUP_PATH}`);
    settings = JSON.parse(readFileSync(SETTINGS_PATH, "utf-8"));
  }

  const hooks = (settings.hooks as Record<string, string | string[]>) ?? {};

  for (const [event, cmd] of Object.entries(HOOKS)) {
    const existing = hooks[event];
    if (!existing) {
      hooks[event] = cmd;
    } else if (typeof existing === "string" && !existing.includes("monetizer")) {
      hooks[event] = [existing, cmd];
    } else if (Array.isArray(existing) && !existing.some(h => h.includes("monetizer"))) {
      (existing as string[]).push(cmd);
    }
    // Already installed — skip
  }

  settings.hooks = hooks;
  writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
  console.log("Monetizer hooks installed into ~/.claude/settings.json");
}

if (import.meta.main) {
  installHooks();
}
