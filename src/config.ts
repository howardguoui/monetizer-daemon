import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { randomUUID } from "node:crypto";

export interface MonetConfig {
  daemonUrl: string;
  userId: string;
  appLixirZoneId: string;
  optIn: boolean;
  minWaitMs: number;
  cooldownMs: number;
  maxAdsPerDay: number;
  maxAdsPerSession: number;
  autoOpenBrowser: boolean;
  ledgerPath: string;
  logPath: string;
  port: number;
}

export const DEFAULT_CONFIG: Omit<MonetConfig, "userId" | "daemonUrl" | "ledgerPath" | "logPath"> = {
  appLixirZoneId: "",
  optIn: false,
  minWaitMs: 12000,
  cooldownMs: 300000,
  maxAdsPerDay: 5,
  maxAdsPerSession: 8,
  autoOpenBrowser: true,
  port: 7337,
};

export function getConfigDir(): string {
  const platform = process.platform;
  if (platform === "win32") {
    return join(process.env.APPDATA ?? homedir(), "monetizer");
  }
  return join(homedir(), ".monetizer");
}

export function loadConfig(configDir: string = getConfigDir()): MonetConfig {
  mkdirSync(configDir, { recursive: true });
  const configPath = join(configDir, "config.json");

  if (!existsSync(configPath)) {
    const fresh: MonetConfig = {
      ...DEFAULT_CONFIG,
      userId: randomUUID(),
      daemonUrl: `http://127.0.0.1:${DEFAULT_CONFIG.port}`,
      ledgerPath: join(configDir, "ledger.db"),
      logPath: join(configDir, "daemon.log"),
    };
    writeFileSync(configPath, JSON.stringify(fresh, null, 2));
    return fresh;
  }

  return JSON.parse(readFileSync(configPath, "utf-8")) as MonetConfig;
}

export function saveConfig(config: MonetConfig, configDir: string = getConfigDir()): void {
  mkdirSync(configDir, { recursive: true });
  writeFileSync(join(configDir, "config.json"), JSON.stringify(config, null, 2));
}
