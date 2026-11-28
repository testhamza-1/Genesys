import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

// Fake Anthropic API so tests run without a key or network cost.
let server, lastRequest;
const fakeReport = {
  summary: "Test summary.", sentiment: null, strengths: ["Clear contact page"], painPoints: ["No live chat"],
  recommendations: ["Add chat"], scores: [{ dimension: "Digital channels", score: 4, evidence: "Email only" },
    { dimension: "Customer sentiment", score: null, evidence: "No reviews" }]
};
before(async () => {
  server = http.createServer((req, res) => {
    let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
      lastRequest = JSON.parse(body);
      const text = lastRequest.output_config?.format ? JSON.stringify(fakeReport) : "Hello from the fake model.";
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ id: "msg_test", type: "message", role: "assistant", model: lastRequest.model,
        content: [{ type: "text", text }], stop_reason: "end_turn", stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 10 } }));
    });
  });
  await new Promise((r) => server.listen(0, r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${server.address().port}`;
  process.env.ANTHROPIC_API_KEY = "test-key";
});
after(() => server.close());

const ev = (body, method = "POST") => ({ requestContext: { http: { method } }, headers: { origin: "https://x.test" }, body: JSON.stringify(body) });

test("htmlToText strips scripts and tags", async () => {
  const { htmlToText } = await import("../src/fetch-pages.js");
  assert.equal(htmlToText("<p>Hi&amp;bye</p><script>evil()</script><div>Two</div>"), "Hi&bye\nTwo");
});

test("internal links: same host, relevant pages only", async () => {
  const { pickInternalLinks } = await import("../src/fetch-pages.js");
  const html = `<a href="/about-us">A</a><a href="/blog/x">B</a><a href="https://other.com/contact">C</a><a href="/contact">D</a><a href="/about-us">dup</a>`;
  assert.deepEqual(pickInternalLinks(html, "https://acme.com/"), ["https://acme.com/about-us", "https://acme.com/contact"]);
});

test("blocks private hosts and no-scrape platforms", async () => {
  const { checkUrl, isNoScrape } = await import("../src/fetch-pages.js");
  for (const u of ["http://127.0.0.1/", "http://169.254.169.254/latest", "http://10.0.0.5/", "http://[::1]/", "file:///etc/passwd", "http://localhost/"])
    await assert.rejects(checkUrl(u), u);
  assert.equal(isNoScrape("https://www.linkedin.com/company/acme"), true);
  assert.equal(isNoScrape("https://www.trustpilot.com/review/acme.com"), false);
});

test("chat: validates input and replies", async () => {
  const { handler } = await import("../src/chat.js");
  assert.equal((await handler(ev({}))).statusCode, 400);
  assert.equal((await handler(ev({}, "OPTIONS"))).statusCode, 204);
  const r = await handler(ev({ messages: [{ role: "assistant", content: "Hi" }, { role: "user", content: "What is NPS?" }] }));
  assert.equal(r.statusCode, 200);
  assert.equal(JSON.parse(r.body).reply, "Hello from the fake model.");
  assert.equal(lastRequest.model, "claude-haiku-5-5");
  assert.equal(lastRequest.messages[0].role, "user"); // leading assistant turn dropped
  assert.equal(r.headers["Access-Control-Allow-Origin"], "*");
});

test("discovery: requires customer, 422 when nothing readable", async () => {
  const { handler } = await import("../src/discovery.js");
  assert.equal((await handler(ev({}))).statusCode, 400);
  const r = await handler(ev({ customer: "Acme", website: "http://127.0.0.1/", socials: { linkedin: "https://linkedin.com/company/acme" } }));
  assert.equal(r.statusCode, 422);
  const body = JSON.parse(r.body);
  assert.equal(body.skipped.length, 2);
});

test("discovery: full run against a local test website", async () => {
  const site = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    if (req.url === "/") res.end(`<h1>Acme Telecom</h1><p>Call us 9-5. We help thousands of customers every day with mobile and broadband plans.</p><a href="/contact">Contact</a><a href="/faq">FAQ</a><script>x()</script>`);
    else res.end(`<h1>${req.url} page</h1><p>Email support@acme.test and we reply within two working days to every request.</p>`);
  });
  await new Promise((r) => site.listen(0, r));
  process.env.TEST_ALLOW_PRIVATE_HOSTS = "1";
  try {
    const { handler } = await import("../src/discovery.js");
    const r = await handler(ev({ customer: "Acme", website: `http://localhost:${site.address().port}/`, vertical: "Telecom",
      socials: { x: "https://x.com/acme" } }));
    const body = JSON.parse(r.body);
    assert.equal(r.statusCode, 200, r.body);
    assert.equal(body.sources.length, 3); // home + contact + faq
    assert.equal(body.skipped[0].reason, "platform does not allow automated access");
    assert.equal(body.benchmarks.length, 5);
    assert.equal(body.benchmarks[0].customer, 4);
    assert.equal(body.benchmarks[4].customer, "-");
    assert.equal(body.vertical, "Telecom");
    assert.match(lastRequest.messages[0].content, /<source id="1" kind="website"[^>]*>\nAcme Telecom\nCall us 9-5./);
    assert.ok(!lastRequest.messages[0].content.includes("x()"));
    assert.equal(lastRequest.model, "claude-haiku-5-5");
  } finally { delete process.env.TEST_ALLOW_PRIVATE_HOSTS; site.close(); }
});
