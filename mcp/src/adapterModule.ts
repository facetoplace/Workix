import type { Job } from "./types.js";

/** Host capabilities passed into downloadable adapter modules. */
export interface AdapterContext {
  dataDir: string;
  env: NodeJS.ProcessEnv;
  log: (msg: string) => void;
}

export interface AdapterMeta {
  id: string;
  version: string;
  platforms: string[];
  envKeys?: string[];
  minCore?: string;
}

export interface FetchJobsResult {
  jobs: Job[];
  error?: string;
  totalCount?: number;
}

export interface AdapterModule {
  meta: AdapterMeta;
  fetchJobs: (
    ctx: AdapterContext,
    opts?: Record<string, unknown>,
  ) => Promise<FetchJobsResult>;
  configured?: () => boolean;
  /** Optional board-specific helpers (submit, OAuth, …). */
  [key: string]: unknown;
}

export interface RegistryModule {
  id: string;
  version: string;
  platforms: string[];
  sha256: string;
  url: string;
  minCore?: string;
  envKeys?: string[];
}

export interface AdapterRegistry {
  updated: string;
  baseUrl: string;
  modules: RegistryModule[];
}

/** Platforms served by core RSS adapter (never downloaded). */
export const CORE_RSS_PLATFORMS = [
  "fl_ru",
  "freelance_ru",
  "weblancer_net",
] as const;

/** Default module id for a platform id (when platforms.json has no module field). */
export const PLATFORM_MODULE_MAP: Record<string, string> = {
  kwork: "kwork",
  freelancehunt: "freelancehunt",
  hh: "hh",
  remoteok: "remoteok",
  remotive: "remotive",
  arbeitnow: "arbeitnow",
  web3career: "web3career",
  reactjobs: "reactjobs",
  aijobs: "aijobs",
  adzuna: "adzuna",
  himalayas: "himalayas",
  weworkremotely: "weworkremotely",
  jobicy: "jobicy",
  working_nomads: "working_nomads",
  themuse: "themuse",
  four_day_week: "four_day_week",
  aidevboard: "aidevboard",
  aquent: "aquent",
  trudvsem: "trudvsem",
  nofluff: "nofluff",
  landing_jobs: "landing_jobs",
  getonbrd: "getonbrd",
  getmatch: "getmatch",
  hn_hiring: "hn_hiring",
  dice: "dice",
  workopia: "workopia",
  jobspipe: "jobspipe",
  the_jobs_api: "the_jobs_api",
  usajobs: "usajobs",
  superjob: "superjob",
  careerjet: "careerjet",
  jooble: "jooble",
  growth_talent: "growth_talent",
  claw_earn: "claw_earn",
  seekclaw: "seekclaw",
  superteam_earn: "superteam_earn",
  rentahuman: "rentahuman",
  openwork: "openwork",
  upwork: "upwork",
  freelancer_com: "freelancer",
  dstore: "dstore",
  telegram: "telegram",
};

/**
 * Feed-only job boards served by the core RSS adapter on `include_jobs`.
 * No module, no key — the URL lives in platforms.json.
 * `reddit` is one multireddit feed, not one platform per subreddit.
 */
export const RSS_JOB_PLATFORMS = [
  "djinni",
  "jobspresso",
  "reddit",
  "dribbble_jobs",
  "startup_jobs",
  "jobscollider",
] as const;

/**
 * Job boards pulled on `include_jobs`, in digest order.
 *
 * `opts` is a fixed payload; boards that need per-call context (hh text,
 * Dream Offer keywords, the JobSpy bridge) stay wired by hand in fetchJobs.
 * `soft` marks boards that skip quietly when their key is absent, so an
 * unkeyed install does not fill the digest with noise about optional sources.
 */
export const JOB_BOARD_MODULES: ReadonlyArray<{
  platform: string;
  module?: string;
  soft?: boolean;
  keywords?: boolean;
  /**
   * Charged per result. Skipped on a bare `include_jobs` — name the platform,
   * or set the opt-in env — so a scheduled digest cannot quietly eat a quota.
   */
  metered?: string;
}> = [
  { platform: "remoteok" },
  { platform: "remotive" },
  { platform: "arbeitnow" },
  { platform: "web3career", keywords: true },
  { platform: "reactjobs", keywords: true },
  { platform: "aijobs", keywords: true },
  { platform: "adzuna", soft: true },
  { platform: "himalayas" },
  { platform: "weworkremotely" },
  { platform: "jobicy" },
  { platform: "working_nomads" },
  { platform: "themuse" },
  { platform: "four_day_week" },
  { platform: "aidevboard" },
  { platform: "aquent" },
  { platform: "trudvsem", keywords: true },
  { platform: "nofluff", keywords: true },
  { platform: "landing_jobs", keywords: true },
  { platform: "getonbrd", keywords: true },
  { platform: "getmatch", keywords: true },
  { platform: "hn_hiring", keywords: true },
  { platform: "dice", keywords: true },
  { platform: "workopia", soft: true, keywords: true },
  {
    platform: "jobspipe",
    soft: true,
    keywords: true,
    metered: "JOBSPIPE_IN_DIGEST",
  },
  {
    platform: "the_jobs_api",
    soft: true,
    keywords: true,
    metered: "THEJOBSAPI_IN_DIGEST",
  },
  { platform: "usajobs", soft: true, keywords: true },
  { platform: "superjob", soft: true, keywords: true },
  { platform: "careerjet", soft: true, keywords: true },
  { platform: "jooble", soft: true, keywords: true },
];

/** Agent/gig marketplaces — pulled when include_agent_gigs is set. */
export const AGENT_GIG_PLATFORMS = [
  "growth_talent",
  "claw_earn",
  "seekclaw",
  "superteam_earn",
  "rentahuman",
  "openwork",
] as const;

/** Agent social/discovery networks. These are catalogued separately from job feeds. */
export const AGENT_NETWORK_PLATFORMS = [
  "the_colony",
  "agent_community",
  "moltbook",
  "chirper_ai",
  "socialaia",
  "getpostingboard",
] as const;
