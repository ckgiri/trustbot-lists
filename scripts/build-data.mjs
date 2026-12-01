// Builds the data: the bot list from trustbot, plus a fresh download of every operator's official
// IP list. Writes data/bots.json, data/ranges.json, data/ranges/<list>.txt and src/generated.ts.
// Run with `npm run data`. CI runs it every week. Exits 1 if a list fails to download; the old
// copy of that list is kept.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { bots as trustbotBots } from "trustbot";

const root = new URL("../", import.meta.url);
const file = (p) => new URL(p, root);

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Stable ids for each list: "<operator>-<list>". They are file names people depend on, so never
// change one; add new lists here.
const IDS = {
  "https://openai.com/gptbot.json": "openai-gptbot",
  "https://openai.com/searchbot.json": "openai-searchbot",
  "https://openai.com/chatgpt-user.json": "openai-chatgpt-user",
  "https://claude.com/crawling/bots.json": "anthropic-claude",
  "https://www.perplexity.com/perplexitybot.json": "perplexity-perplexitybot",
  "https://www.perplexity.com/perplexity-user.json": "perplexity-user",
  "https://mistral.ai/mistralai-user-ips.json": "mistral-user",
  "https://index.commoncrawl.org/ccbot.json": "commoncrawl-ccbot",
  "https://duckduckgo.com/duckduckbot.json": "duckduckgo-duckduckbot",
  "https://duckduckgo.com/duckassistbot.json": "duckduckgo-duckassistbot",
  "https://www.bing.com/toolbox/bingbot.json": "microsoft-bingbot",
  "https://search.developer.apple.com/applebot.json": "apple-applebot",
  "https://developers.google.com/static/search/apis/ipranges/googlebot.json": "google-common-crawlers",
  "https://developers.google.com/static/search/apis/ipranges/special-crawlers.json": "google-special-crawlers",
  "https://developers.google.com/static/search/apis/ipranges/user-triggered-fetchers.json": "google-user-triggered-fetchers",
  "https://developers.google.com/static/search/apis/ipranges/user-triggered-fetchers-google.json": "google-user-triggered-fetchers-google",
};

/** The id of an IP list. A list not in IDS gets one from its operator and file name. */
function listId(url, operator) {
  return IDS[url] ?? `${slug(operator.split(" ")[0])}-${slug(new URL(url).pathname.split("/").pop().replace(/\.json$/, ""))}`;
}

function cidrs(data) {
  const out = [];
  const walk = (v) => {
    if (typeof v === "string") {
      if (/^[0-9a-fA-F:.]+\/\d{1,3}$/.test(v)) out.push(v.toLowerCase());
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(data);
  return [...new Set(out)].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
}

// Every list, with the operator that publishes it.
const sources = new Map();
for (const b of trustbotBots) for (const url of b.ipRanges ?? []) if (!sources.has(url)) sources.set(url, { id: listId(url, b.operator), operator: b.operator });

let previous = { lists: {} };
try {
  previous = JSON.parse(await readFile(file("data/ranges.json"), "utf8"));
} catch {}

const failed = [];
const lists = {};
await Promise.all(
  [...sources].map(async ([url, { id, operator }]) => {
    try {
      const res = await fetch(url, {
        headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (compatible; trustbot-lists; +https://github.com/ckgiri/trustbot-lists)" },
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const all = cidrs(JSON.parse(await res.text()));
      if (!all.length) throw new Error("no IP ranges in it");
      const old = previous.lists[id];
      const same = old && [...old.ipv4, ...old.ipv6].join() === [...all.filter((c) => !c.includes(":")), ...all.filter((c) => c.includes(":"))].join();
      lists[id] = {
        id,
        operator,
        url,
        downloaded: same ? old.downloaded : new Date().toISOString().slice(0, 10),
        ipv4: all.filter((c) => !c.includes(":")),
        ipv6: all.filter((c) => c.includes(":")),
      };
      console.log(`✔ ${id.padEnd(40)} ${all.length} ranges`);
    } catch (error) {
      failed.push(url);
      if (previous.lists[id]) lists[id] = previous.lists[id];
      console.log(`✘ ${id.padEnd(40)} ${error.cause?.code ?? error.message}${previous.lists[id] ? ", kept the old copy" : ""}`);
    }
  }),
);

const sortedLists = Object.fromEntries(Object.keys(lists).sort().map((k) => [k, lists[k]]));
const bots = trustbotBots.map((b) => ({
  name: b.name,
  operator: b.operator,
  kind: b.kind,
  userAgent: b.signatureAgent && b.match?.length === 0 ? [] : [b.name, ...(b.match ?? [])],
  verify: {
    ipRanges: (b.ipRanges ?? []).map((u) => sources.get(u).id),
    rdns: b.rdns ?? [],
    signatureAgent: b.signatureAgent ?? null,
  },
  docs: b.docs ?? null,
}));

const updated = Object.values(sortedLists).reduce((max, l) => (l.downloaded > max ? l.downloaded : max), "");
const ranges = { updated, lists: sortedLists };

await mkdir(file("data/ranges"), { recursive: true });
await writeFile(file("data/bots.json"), JSON.stringify(bots, null, 2) + "\n");
await writeFile(file("data/ranges.json"), JSON.stringify(ranges, null, 2) + "\n");
for (const l of Object.values(sortedLists)) {
  const header = `# ${l.operator}: ${l.id}\n# Source: ${l.url}\n# Downloaded: ${l.downloaded}\n`;
  await writeFile(file(`data/ranges/${l.id}.txt`), header + [...l.ipv4, ...l.ipv6].join("\n") + "\n");
}
await writeFile(
  file("src/generated.ts"),
  `// Generated by scripts/build-data.mjs. Do not edit by hand.
import type { BotInfo, IpList } from "./types.js";

export const updated = ${JSON.stringify(updated)};
export const botData: readonly BotInfo[] = ${JSON.stringify(bots)};
export const listData: Readonly<Record<string, IpList>> = ${JSON.stringify(sortedLists)};
`,
);
console.log(`\n${bots.length} bots, ${Object.keys(sortedLists).length} IP lists, updated ${updated}`);
if (failed.length) process.exit(1);
