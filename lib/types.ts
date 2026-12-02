export type LinkStatus = "active" | "new" | "lost";

export interface Backlink {
  id: string;
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  anchor: string;
  rel: "dofollow" | "nofollow";
  dr: number; // domain rating 0-100
  category: string;
  firstSeen: string;
  lastChecked: string;
  status: LinkStatus;
  origin: "demo" | "manual" | "api" | "import"; // demo = sample data; manual = user-added; api = from DataForSEO. manual/api are real URLs and can be verified live
}

export interface HistoryPoint {
  date: string;
  total: number;
  domains: number;
}

export interface Db {
  site: string | null;
  competitors: string[];
  backlinks: Backlink[];
  history: HistoryPoint[];
  lastSync: string | null;
  cache: Record<string, { at: string; data: unknown }>;
}

export interface RefDomain { domain: string; dr: number; category: string; backlinks: number }

export interface Opportunity {
  domain: string;
  dr: number;
  category: string;
  type: string;
  linksTo: string[]; // competitors that have a link from this domain
  score: number;
  reason: string;
}
