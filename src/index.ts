import { botData, listData, updated } from "./generated.js";
import type { BotInfo, IpList } from "./types.js";

export type { BotInfo, BotKind, IpList } from "./types.js";

declare const __VERSION__: string;
/** Version of this package. */
export const version: string = typeof __VERSION__ === "string" ? __VERSION__ : "0.0.0-dev";

/** When the IP lists were last downloaded and found changed (YYYY-MM-DD). */
export { updated };

/** Every known bot: AI crawlers and agents, search engines, other Google fetchers, link previews. */
export const bots: readonly BotInfo[] = botData;

/** Every operator's official IP list, keyed by id ("openai-gptbot", "google-common-crawlers"…). */
export const lists: Readonly<Record<string, IpList>> = listData;

/** A bot by name, case-insensitively. */
export function getBot(name: string): BotInfo | undefined {
  const n = name.toLowerCase();
  return bots.find((b) => b.name.toLowerCase() === n);
}

/** Whether a bot can be verified at all: by IP ranges, reverse DNS or a signature. */
export function canVerify(bot: BotInfo): boolean {
  return Boolean(bot.verify.ipRanges.length || bot.verify.rdns.length || bot.verify.signatureAgent);
}

export interface RangeOptions {
  /** Include IPv4 ranges. Default: true. */
  ipv4?: boolean;
  /** Include IPv6 ranges. Default: true. */
  ipv6?: boolean;
}

/**
 * The official IP ranges of one or more bots, deduplicated. Bots that publish no IP list (verified
 * by reverse DNS or signature only) add nothing.
 *
 * ```js
 * rangesFor("GPTBot");                       // ["4.227.36.0/25", …]
 * rangesFor(["GPTBot", "ClaudeBot"], { ipv6: false });
 * ```
 */
export function rangesFor(names: string | readonly string[], options: RangeOptions = {}): string[] {
  const out = new Set<string>();
  for (const name of typeof names === "string" ? [names] : names) {
    const bot = getBot(name);
    if (!bot) throw new TypeError(`Unknown bot "${name}". See bots for the list.`);
    for (const id of bot.verify.ipRanges) {
      const list = lists[id];
      if (!list) continue;
      if (options.ipv4 !== false) list.ipv4.forEach((c) => out.add(c));
      if (options.ipv6 !== false) list.ipv6.forEach((c) => out.add(c));
    }
  }
  return [...out];
}

export type Format = "txt" | "json" | "nginx" | "apache" | "caddy" | "cloudflare";
export const formats: readonly Format[] = ["txt", "json", "nginx", "apache", "caddy", "cloudflare"];

/**
 * IP ranges as a ready-to-paste allowlist:
 *
 * - `txt`: one range per line
 * - `json`: a JSON array
 * - `nginx`: `allow` lines, for a `location` or `geo` block
 * - `apache`: a `Require ip` line, for `<RequireAny>`
 * - `caddy`: a `remote_ip` matcher
 * - `cloudflare`: a WAF expression, `ip.src in {…}`
 */
export function format(ranges: readonly string[], as: Format = "txt"): string {
  switch (as) {
    case "txt":
      return ranges.join("\n");
    case "json":
      return JSON.stringify(ranges, null, 2);
    case "nginx":
      return ranges.map((r) => `allow ${r};`).join("\n");
    case "apache":
      return `Require ip ${ranges.join(" ")}`;
    case "caddy":
      return `@verified_bots remote_ip ${ranges.join(" ")}`;
    case "cloudflare":
      return `(ip.src in {${ranges.join(" ")}})`;
    default:
      throw new TypeError(`Unknown format "${String(as)}". Use: ${formats.join(", ")}.`);
  }
}
