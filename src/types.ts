export type BotKind = "ai" | "search" | "social" | "other";

export interface BotInfo {
  /** The name the bot sends in its User-Agent, e.g. "GPTBot". */
  name: string;
  /** Company or project that runs it. */
  operator: string;
  kind: BotKind;
  /** User-Agent tokens that identify it. A trailing `*` means any letters or digits follow. Empty for agents that send a browser User-Agent. */
  userAgent: string[];
  /** How a request from it can be proven real. All empty means it can't be. */
  verify: {
    /** Ids of its operator's official IP lists, keys of `lists`. */
    ipRanges: string[];
    /** Reverse-DNS hostname suffixes of real requests, to confirm with a forward lookup. */
    rdns: string[];
    /** Origin in the `Signature-Agent` header of its signed requests (Web Bot Auth). */
    signatureAgent: string | null;
  };
  /** The operator's documentation. */
  docs: string | null;
}

export interface IpList {
  /** Short id, e.g. "openai-gptbot". */
  id: string;
  operator: string;
  /** Where the operator publishes it. */
  url: string;
  /** When it last changed, as far as this package knows (YYYY-MM-DD). */
  downloaded: string;
  ipv4: string[];
  ipv6: string[];
}
