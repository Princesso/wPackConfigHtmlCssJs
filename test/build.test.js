const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const dist = path.join(root, "dist");

before(() => {
  execFileSync("npm", ["run", "build"], { cwd: root, stdio: "pipe" });
});

test("build writes index.html, a hashed bundle and the extracted CSS", () => {
  const files = fs.readdirSync(dist);
  assert.ok(files.includes("index.html"), "dist/index.html is missing");
  assert.ok(files.includes("main.css"), "dist/main.css is missing");
  assert.ok(
    files.some((f) => /^main\.[0-9a-f]+\.js$/.test(f)),
    "hashed main bundle is missing"
  );
});

test("index.html links the generated bundle and stylesheet exactly once", () => {
  const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  const scripts = html.match(/<script[^>]+src=/g) || [];
  const styles = html.match(/<link[^>]+stylesheet/g) || [];
  assert.equal(scripts.length, 1, "expected exactly one script tag");
  assert.equal(styles.length, 1, "expected exactly one stylesheet link");
  assert.match(html, /src=["']?main\.[0-9a-f]+\.js/);
  assert.doesNotMatch(html, /src=["']?main\.js/);
});

test("bundle keeps the ES6 entry point and CSS keeps its rule", () => {
  const bundle = fs
    .readdirSync(dist)
    .find((f) => /^main\.[0-9a-f]+\.js$/.test(f));
  const js = fs.readFileSync(path.join(dist, bundle), "utf8");
  assert.match(js, /iAmJavascriptES6/);
  const css = fs.readFileSync(path.join(dist, "main.css"), "utf8");
  assert.match(css, /line-height:\s*2/);
});
