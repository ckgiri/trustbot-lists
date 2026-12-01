<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ckgiri/trustbot-lists/main/docs/logo-dark.svg">
    <img src="https://raw.githubusercontent.com/ckgiri/trustbot-lists/main/docs/logo.svg" alt="@trustbot/lists" width="480">
  </picture>
</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@trustbot/lists"><img src="https://img.shields.io/npm/v/@trustbot/lists" alt="npm version"></a>
  <a href="https://bundlephobia.com/package/@trustbot/lists"><img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="zero dependencies"></a>
  <a href="https://github.com/ckgiri/trustbot-lists/actions/workflows/update.yml"><img src="https://img.shields.io/badge/IP%20lists-updated%20weekly-blue" alt="IP lists updated weekly"></a>
  <a href="https://github.com/ckgiri/trustbot-lists/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@trustbot/lists" alt="MIT license"></a>
</p>

**The data behind [trustbot](https://github.com/ckgiri/trustbot), without the code.** 41 known bots with who runs them and how to verify them, plus every operator's official IP ranges (OpenAI, Anthropic, Google, Microsoft, Apple, Perplexity, Mistral, DuckDuckGo, Common Crawl), refreshed every week.

Use it as JSON from any language, as plain-text lists for a firewall, or as ready-to-paste allowlists for nginx, Apache, Caddy and Cloudflare.

<p align="center">
  <img src="https://raw.githubusercontent.com/ckgiri/trustbot-lists/main/docs/cli.png" alt="npx @trustbot/lists printing an nginx allowlist for GPTBot and ClaudeBot, a Cloudflare WAF expression for Googlebot and bingbot, and the list of IP lists" width="820">
</p>

```bash
npx @trustbot/lists ranges GPTBot ClaudeBot --format nginx
# allow 4.227.36.0/25;
# allow 20.125.66.80/28;
# …
```

## When to use this, and when to use trustbot

| You want to… | Use |
|---|---|
| Check a request in your app: is this GPTBot real? | [trustbot](https://www.npmjs.com/package/trustbot): it also checks reverse DNS and signatures, and keeps the lists fresh at runtime |
| Allowlist real bots in nginx, Apache, Caddy or a Cloudflare WAF rule | this package's CLI |
| Feed the data into Python, Go, a SIEM or a spreadsheet | `bots.json`, `ranges.json` or the `.txt` files |
| Know who runs a bot and how it can be verified | `bots.json` |

An IP allowlist only covers bots that publish IP lists. Yandex, Baidu and Amazon verify by reverse DNS instead, and ChatGPT agent by signature, so they need trustbot.

## Command line

```bash
npx @trustbot/lists ranges <bot...> [--format txt|json|nginx|apache|caddy|cloudflare] [--ipv4|--ipv6]
npx @trustbot/lists bots [--kind ai|search|social|other]
npx @trustbot/lists lists
```

```bash
# A Cloudflare WAF expression that matches real Googlebot and bingbot
npx @trustbot/lists ranges Googlebot bingbot --format cloudflare

# Real OpenAI crawlers for an Apache <RequireAny> block, IPv4 only
npx @trustbot/lists ranges GPTBot OAI-SearchBot ChatGPT-User --format apache --ipv4
```

## JavaScript

```js
import { bots, lists, rangesFor, format, getBot, updated } from "@trustbot/lists";

rangesFor("GPTBot");                              // ["4.227.36.0/25", …]
rangesFor(["ClaudeBot", "PerplexityBot"], { ipv6: false });
format(rangesFor("Googlebot"), "nginx");          // "allow 34.22.85.0/27;\n…"

getBot("Amazonbot").verify;                       // { ipRanges: [], rdns: ["crawl.amazonbot.amazon"], signatureAgent: null }
lists["openai-gptbot"].downloaded;                // "2026-12-01"
```

| Export | |
|---|---|
| `bots` | Every bot: `{ name, operator, kind, userAgent, verify: { ipRanges, rdns, signatureAgent }, docs }` |
| `lists` | Every IP list by id: `{ id, operator, url, downloaded, ipv4, ipv6 }` |
| `rangesFor(names, { ipv4?, ipv6? })` | The ranges of one or more bots, deduplicated |
| `format(ranges, as)` | `txt`, `json`, `nginx`, `apache`, `caddy` or `cloudflare` |
| `getBot(name)`, `canVerify(bot)` | Look one up; whether it can be verified at all |
| `updated` | When an IP list last changed |

Zero dependencies. Works in Node, Deno, Bun, browsers and edge runtimes.

## Files

The same data, without JavaScript:

| File | |
|---|---|
| `@trustbot/lists/bots.json` | Every bot and how to verify it |
| `@trustbot/lists/ranges.json` | Every IP list, with its source URL and date |
| `@trustbot/lists/ranges/<id>.txt` | One list, one range per line, with a comment header |

From a CDN, with no install: `https://cdn.jsdelivr.net/npm/@trustbot/lists/data/ranges/openai-gptbot.txt`

## IP lists

| Id | Operator | Ranges |
|---|---|---|
| `anthropic-claude` | Anthropic | 14 |
| `apple-applebot` | Apple | 24 |
| `commoncrawl-ccbot` | Common Crawl | 5 |
| `duckduckgo-duckassistbot` | DuckDuckGo | 486 |
| `duckduckgo-duckduckbot` | DuckDuckGo | 486 |
| `google-common-crawlers` | Google | 317 |
| `google-special-crawlers` | Google | 272 |
| `google-user-triggered-fetchers` | Google | 1096 |
| `google-user-triggered-fetchers-google` | Google | 504 |
| `microsoft-bingbot` | Microsoft | 29 |
| `mistral-user` | Mistral AI | 4 |
| `openai-chatgpt-user` | OpenAI | 367 |
| `openai-gptbot` | OpenAI | 18 |
| `openai-searchbot` | OpenAI | 39 |
| `perplexity-perplexitybot` | Perplexity | 21 |
| `perplexity-user` | Perplexity | 10 |

Ids never change, so file paths stay stable. Every list is downloaded from the operator's own published URL; nothing is collected or guessed.

## Freshness

A GitHub Action downloads every list each Monday. When one changes, it opens a pull request, and a patch release follows. IP lists change rarely, but they do change, so update this package regularly, or use [trustbot](https://www.npmjs.com/package/trustbot), which refreshes them at runtime.

## License

MIT © CK Giri. The IP ranges are published by their operators.
