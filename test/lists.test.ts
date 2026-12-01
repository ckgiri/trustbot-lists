import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bots, canVerify, format, getBot, lists, rangesFor, updated } from "../src/index.js";

const CIDR = /^[0-9a-f:.]+\/\d{1,3}$/;

describe("data", () => {
  it("has the bots and lists", () => {
    expect(bots.length).toBeGreaterThanOrEqual(40);
    expect(Object.keys(lists).length).toBeGreaterThanOrEqual(16);
    expect(updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("every list is well-formed and every bot points to real lists", () => {
    for (const l of Object.values(lists)) {
      expect(l.url).toMatch(/^https:\/\//);
      expect(l.ipv4.length + l.ipv6.length).toBeGreaterThan(0);
      for (const c of l.ipv4) expect(c).toMatch(CIDR), expect(c).not.toContain(":");
      for (const c of l.ipv6) expect(c).toMatch(CIDR), expect(c).toContain(":");
    }
    for (const b of bots) for (const id of b.verify.ipRanges) expect(lists[id], `${b.name} -> ${id}`).toBeDefined();
  });

  it("matches the JSON and text files", () => {
    const json = JSON.parse(readFileSync(new URL("../data/ranges.json", import.meta.url), "utf8"));
    expect(json.lists).toEqual(lists);
    expect(JSON.parse(readFileSync(new URL("../data/bots.json", import.meta.url), "utf8"))).toEqual(bots);
    const txt = readFileSync(new URL("../data/ranges/openai-gptbot.txt", import.meta.url), "utf8");
    const body = txt.split("\n").filter((l) => l && !l.startsWith("#"));
    expect(body).toEqual([...lists["openai-gptbot"]!.ipv4, ...lists["openai-gptbot"]!.ipv6]);
  });
});

describe("rangesFor", () => {
  it("returns a bot's ranges", () => {
    expect(rangesFor("GPTBot")).toEqual([...lists["openai-gptbot"]!.ipv4, ...lists["openai-gptbot"]!.ipv6]);
    expect(rangesFor("claudebot")).toEqual(rangesFor("Claude-User")); // one list for all of Anthropic's bots
  });

  it("merges bots, dedupes, and filters by IP version", () => {
    const both = rangesFor(["ClaudeBot", "Claude-User", "GPTBot"]);
    expect(new Set(both).size).toBe(both.length);
    expect(rangesFor("Googlebot", { ipv6: false }).every((c) => !c.includes(":"))).toBe(true);
    expect(rangesFor("Googlebot", { ipv4: false }).every((c) => c.includes(":"))).toBe(true);
  });

  it("is empty for bots verified another way, and throws on unknown bots", () => {
    expect(rangesFor("YandexBot")).toEqual([]);
    expect(canVerify(getBot("YandexBot")!)).toBe(true);
    expect(canVerify(getBot("Bytespider")!)).toBe(false);
    expect(() => rangesFor("NoSuchBot")).toThrow(/Unknown bot/);
  });
});

describe("format", () => {
  const r = ["192.0.2.0/24", "2001:db8::/32"];
  it("writes each format", () => {
    expect(format(r)).toBe("192.0.2.0/24\n2001:db8::/32");
    expect(JSON.parse(format(r, "json"))).toEqual(r);
    expect(format(r, "nginx")).toBe("allow 192.0.2.0/24;\nallow 2001:db8::/32;");
    expect(format(r, "apache")).toBe("Require ip 192.0.2.0/24 2001:db8::/32");
    expect(format(r, "caddy")).toBe("@verified_bots remote_ip 192.0.2.0/24 2001:db8::/32");
    expect(format(r, "cloudflare")).toBe("(ip.src in {192.0.2.0/24 2001:db8::/32})");
    expect(() => format(r, "x" as never)).toThrow();
  });
});
