#!/usr/bin/env node
import { bots, canVerify, format, formats, getBot, lists, rangesFor, updated, version, type Format } from "./index.js";

const HELP = `@trustbot/lists ${version} (IP lists from ${updated})

Usage
  trustbot-lists ranges <bot...> [--format ${formats.join("|")}] [--ipv4|--ipv6]
                     Official IP ranges of one or more bots, ready to paste
  trustbot-lists bots [--kind ai|search|social|other]
                     Every bot and how it can be verified
  trustbot-lists lists
                     Every IP list, its operator, size and date

Examples
  npx @trustbot/lists ranges GPTBot ClaudeBot --format nginx
  npx @trustbot/lists ranges Googlebot --ipv4 > googlebot.txt
`;

const args = process.argv.slice(2);
const value = (flag: string) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const positional = args.filter((a, i) => !a.startsWith("-") && !["--format", "--kind"].includes(args[i - 1] ?? ""));

function main(): number {
  const [command, ...rest] = positional;
  if (!command || args.includes("-h") || args.includes("--help")) {
    console.log(HELP);
    return command ? 0 : 2;
  }
  if (args.includes("-v") || args.includes("--version")) {
    console.log(version);
    return 0;
  }
  if (command === "ranges") {
    if (!rest.length) {
      console.error("Name at least one bot, e.g. trustbot-lists ranges GPTBot");
      return 2;
    }
    const unknown = rest.filter((n) => !getBot(n));
    if (unknown.length) {
      console.error(`Unknown bot: ${unknown.join(", ")}. Run "trustbot-lists bots" to see them.`);
      return 2;
    }
    const as = (value("--format") ?? "txt") as Format;
    if (!formats.includes(as)) {
      console.error(`Unknown format "${as}". Use: ${formats.join(", ")}.`);
      return 2;
    }
    const ranges = rangesFor(rest, { ipv4: !args.includes("--ipv6"), ipv6: !args.includes("--ipv4") });
    if (!ranges.length) {
      console.error(`${rest.join(", ")} publish${rest.length > 1 ? "" : "es"} no IP list. Verify with reverse DNS or a signature instead (see trustbot).`);
      return 1;
    }
    console.log(format(ranges, as));
    return 0;
  }
  if (command === "bots") {
    const kind = value("--kind");
    const shown = bots.filter((b) => !kind || b.kind === kind);
    const w = Math.max(...shown.map((b) => b.name.length)) + 2;
    const ow = Math.max(...shown.map((b) => b.operator.length)) + 2;
    for (const b of shown) {
      const how = [b.verify.signatureAgent && "signature", b.verify.ipRanges.length && "ip-ranges", b.verify.rdns.length && "rdns"].filter(Boolean).join(", ");
      console.log(`${b.name.padEnd(w)}${b.operator.padEnd(ow)}${b.kind.padEnd(8)}${how || "none"}`);
    }
    console.log(`\n${shown.length} bots, ${shown.filter(canVerify).length} verifiable`);
    return 0;
  }
  if (command === "lists") {
    const all = Object.values(lists);
    const w = Math.max(...all.map((l) => l.id.length)) + 2;
    for (const l of all) console.log(`${l.id.padEnd(w)}${String(l.ipv4.length + l.ipv6.length).padStart(5)} ranges  ${l.downloaded}  ${l.url}`);
    return 0;
  }
  console.error(`Unknown command "${command}". Run trustbot-lists --help.`);
  return 2;
}

process.exitCode = main();
