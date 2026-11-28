// Safe-ish page fetching for the discovery Lambda.
import { lookup } from "node:dns/promises";
import net from "node:net";

// Platforms whose terms forbid automated collection; we never fetch these.
const NO_SCRAPE = ["linkedin.com", "instagram.com", "facebook.com", "fb.com", "x.com", "twitter.com", "tiktok.com"];
const PAGE_CHARS = 12000;
const UA = "BayanatCX-Discovery/1.0 (+https://bayanatcx.com)";

function isPrivateIp(ip) {
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivateIp(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export function isNoScrape(url) {
  try { const h = new URL(url).hostname.toLowerCase(); return NO_SCRAPE.some((d) => h === d || h.endsWith("." + d)); }
  catch { return false; }
}

export async function checkUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Error("invalid URL"); }
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("only http(s) URLs are allowed");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if ((host === "localhost" && !process.env.TEST_ALLOW_PRIVATE_HOSTS) || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("host not allowed");
  const addrs = net.isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  // TEST_ALLOW_PRIVATE_HOSTS is only for the local test suite; never set it in AWS.
  if (!process.env.TEST_ALLOW_PRIVATE_HOSTS && addrs.some((a) => isPrivateIp(a.address))) throw new Error("host not allowed");
  return u;
}

export function htmlToText(html) {
  return html
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t\r\f\v]+/g, " ").replace(/ *\n */g, "\n").replace(/\n+/g, "\n").trim();
}

// Fetch one page (following up to 3 redirects, re-checking each hop). Returns {url, html} or throws.
export async function fetchPage(raw) {
  let url = (await checkUrl(raw)).toString();
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(url, { redirect: "manual", headers: { "User-Agent": UA, Accept: "text/html" }, signal: AbortSignal.timeout(10000) });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = (await checkUrl(new URL(res.headers.get("location"), url).toString())).toString();
      continue;
    }
    if (!res.ok) throw new Error("HTTP " + res.status);
    const type = res.headers.get("content-type") || "";
    if (!type.includes("html") && !type.includes("text")) throw new Error("not a web page");
    return { url, html: (await res.text()).slice(0, 2_000_000) };
  }
  throw new Error("too many redirects");
}

// Pick useful internal pages (about, contact, FAQ, support, services) from the homepage links.
export function pickInternalLinks(html, baseUrl, max = 4) {
  const base = new URL(baseUrl);
  const want = /(about|contact|faq|help|support|service|customer|care|complain|feedback|policy|return|refund)/i;
  const seen = new Set([base.origin + base.pathname]);
  const out = [];
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)) {
    let u;
    try { u = new URL(m[1], base); } catch { continue; }
    if (u.hostname !== base.hostname || !want.test(u.pathname)) continue;
    const key = u.origin + u.pathname;
    if (seen.has(key)) continue;
    seen.add(key); out.push(u.toString());
    if (out.length >= max) break;
  }
  return out;
}

// Gather text from the website (+ a few internal pages) and any review URLs.
export async function gatherSources({ website, reviewUrls = [] }) {
  const pages = [], skipped = [];
  const add = (url, html, kind) => pages.push({ url, kind, text: htmlToText(html).slice(0, PAGE_CHARS) });

  if (website) {
    try {
      const home = await fetchPage(website);
      add(home.url, home.html, "website");
      const extra = pickInternalLinks(home.html, home.url);
      const results = await Promise.allSettled(extra.map(fetchPage));
      results.forEach((r, i) => r.status === "fulfilled" ? add(r.value.url, r.value.html, "website") : skipped.push({ url: extra[i], reason: r.reason.message }));
    } catch (e) { skipped.push({ url: website, reason: e.message }); }
  }
  for (const url of reviewUrls) {
    if (isNoScrape(url)) { skipped.push({ url, reason: "platform does not allow automated access" }); continue; }
    try { const p = await fetchPage(url); add(p.url, p.html, "reviews"); }
    catch (e) { skipped.push({ url, reason: e.message }); }
  }
  return { pages: pages.filter((p) => p.text.length > 50), skipped };
}
