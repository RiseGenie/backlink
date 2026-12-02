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
  origin: "demo" | "manual"; // demo = generated sample data, manual = user-added, verifiable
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
}

export interface Opportunity {
  domain: string;
  dr: number;
  category: string;
  type: string;
  linksTo: string[]; // competitors that have a link from this domain
  score: number;
  reason: string;
}
