import net from "net";
import dns from "dns/promises";

export interface VerifyResult {
  found: boolean;
  rel?: "dofollow" | "nofollow";
  anchor?: string;
  httpStatus?: number;
  error?: string;
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  }
  const v = ip.toLowerCase();
  return v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("::ffff:");
}

/** Blocks loopback/private targets so the verifier can't be used for SSRF. */
async function assertPublicUrl(url: string): Promise<URL> {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol)) throw new Error("Only http(s) URLs are allowed");
  const addrs = net.isIP(u.hostname) ? [{ address: u.hostname }] : await dns.lookup(u.hostname, { all: true });
  if (addrs.some((a) => isPrivateIp(a.address))) throw new Error("Private addresses are not allowed");
  return u;
}

/** Fetches `sourceUrl` and looks for an <a> pointing at `targetHost`. */
export async function verifyBacklink(sourceUrl: string, targetHost: string): Promise<VerifyResult> {
  try {
    await assertPublicUrl(sourceUrl);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    const res = await fetch(sourceUrl, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: { "user-agent": "BacklinkMonitorBot/1.0 (+link verification)" },
    });
    clearTimeout(timer);
    if (!res.ok) return { found: false, httpStatus: res.status, error: `HTTP ${res.status}` };
    const html = (await res.text()).slice(0, 3_000_000);
    const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      const href = /href\s*=\s*["']([^"']+)["']/i.exec(m[1])?.[1];
      if (!href) continue;
      let host = "";
      try { host = new URL(href, sourceUrl).hostname.replace(/^www\./, ""); } catch { continue; }
      if (host === targetHost || host.endsWith("." + targetHost)) {
        const rel = /rel\s*=\s*["']([^"']+)["']/i.exec(m[1])?.[1] ?? "";
        const nofollow = /(nofollow|sponsored|ugc)/i.test(rel);
        return {
          found: true,
          rel: nofollow ? "nofollow" : "dofollow",
          anchor: m[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 120) || "(image/empty)",
          httpStatus: res.status,
        };
      }
    }
    return { found: false, httpStatus: res.status };
  } catch (e) {
    return { found: false, error: e instanceof Error ? e.message : "Request failed" };
  }
}
