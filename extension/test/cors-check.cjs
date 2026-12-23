// Checks the extension in Chromium: reads of a file on key4hep.web.cern.ch
// (no CORS headers) from a listed page origin, with and without it.
// Usage: node extension/test/cors-check.cjs   (needs playwright, network)
const { chromium } = require("playwright");
const http = require("node:http");
const path = require("node:path");
const assert = require("node:assert/strict");

const extension = path.resolve(__dirname, "..");
const file =
  "https://key4hep.web.cern.ch/testFiles/EDM4hep/edm4hep_example_v00-99-04_podio_v01-06.root";

// An empty page to make the requests from, on a listed origin (127.0.0.1)
// and on one the rules do not list (127.0.0.2).
function serve(host) {
  const server = http.createServer((_, res) => res.end("<!doctype html>"));
  return new Promise((ok) => server.listen(0, host, () => ok(server)));
}

async function reads(withExtension, origin) {
  const proxy = process.env.HTTPS_PROXY
    ? { server: process.env.HTTPS_PROXY, bypass: "127.0.0.1,127.0.0.2" }
    : undefined;
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    proxy,
    args: withExtension
      ? [
          `--disable-extensions-except=${extension}`,
          `--load-extension=${extension}`,
        ]
      : [],
  });
  const page = await context.newPage();
  await page.goto(origin);
  const detected = await page.evaluate(
    () => document.documentElement.dataset.eedeCors ?? null,
  );
  const result = await page.evaluate(async (url) => {
    const attempt = async (init) => {
      try {
        const res = await fetch(url, init);
        return `${res.status} ${res.headers.get("content-range") ?? res.headers.get("content-type")}`;
      } catch {
        return "blocked";
      }
    };
    return {
      single: await attempt({ headers: { Range: "bytes=0-3" } }),
      // not a CORS-safelisted Range: needs a preflight
      multi: await attempt({ headers: { Range: "bytes=0-3,100-103" } }),
      post: await attempt({ method: "POST", body: "x" }),
    };
  }, file);
  await context.close();
  return { ...result, detected };
}

(async () => {
  const listed = await serve("127.0.0.1");
  const unlisted = await serve("127.0.0.2");
  const at = (s) => `http://${s.address().address}:${s.address().port}/`;
  try {
    const without = await reads(false, at(listed));
    console.log("without extension:      ", without);
    assert.equal(without.single, "blocked");
    assert.equal(without.detected, null);

    const withExt = await reads(true, at(listed));
    console.log("with extension:         ", withExt);
    assert.match(withExt.single, /^206 bytes 0-3\/\d+$/);
    assert.match(withExt.multi, /^206 multipart\/byteranges/);
    assert.equal(withExt.post, "blocked");
    const { version, hosts } = JSON.parse(withExt.detected);
    assert.match(version, /^\d+\.\d+\.\d+$/);
    assert.ok(hosts.includes("key4hep.web.cern.ch"));
    assert.ok(!hosts.includes("127.0.0.1"));

    const other = await reads(true, at(unlisted));
    console.log("with, unlisted origin:  ", other);
    assert.equal(other.single, "blocked");
    assert.equal(other.detected, null);
    console.log("ok");
  } finally {
    listed.close();
    unlisted.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
