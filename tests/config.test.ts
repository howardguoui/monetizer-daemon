import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { mkdirSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";
import { loadConfig, saveConfig, DEFAULT_CONFIG, type MonetConfig } from "../src/config";

const TEST_DIR = join(import.meta.dir, ".test-config");

beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
afterEach(() => rmSync(TEST_DIR, { recursive: true, force: true }));

describe("loadConfig", () => {
  it("returns defaults when config file does not exist", () => {
    const cfg = loadConfig(TEST_DIR);
    expect(cfg.optIn).toBe(false);
    expect(cfg.minWaitMs).toBe(12000);
    expect(cfg.maxAdsPerDay).toBe(5);
    expect(cfg.maxAdsPerSession).toBe(8);
    expect(cfg.cooldownMs).toBe(300000);
    expect(cfg.userId).toBeTruthy();
    expect(cfg.userId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("creates config file on first load", () => {
    loadConfig(TEST_DIR);
    expect(existsSync(join(TEST_DIR, "config.json"))).toBe(true);
  });

  it("reads existing config from disk", () => {
    const cfg = loadConfig(TEST_DIR);
    cfg.optIn = true;
    cfg.appLixirZoneId = "zone-123";
    saveConfig(cfg, TEST_DIR);

    const cfg2 = loadConfig(TEST_DIR);
    expect(cfg2.optIn).toBe(true);
    expect(cfg2.appLixirZoneId).toBe("zone-123");
  });
});

describe("saveConfig", () => {
  it("merges partial updates without losing other keys", () => {
    const cfg = loadConfig(TEST_DIR);
    cfg.optIn = true;
    saveConfig(cfg, TEST_DIR);

    const cfg2 = loadConfig(TEST_DIR);
    cfg2.appLixirZoneId = "zone-456";
    saveConfig(cfg2, TEST_DIR);

    const cfg3 = loadConfig(TEST_DIR);
    expect(cfg3.optIn).toBe(true);
    expect(cfg3.appLixirZoneId).toBe("zone-456");
  });
});
