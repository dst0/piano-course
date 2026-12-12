// Test: every external <script src> carries Subresource Integrity (CodeQL js/functionality-from-untrusted-source)
// Run via: node tests/run.js

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { runTest } = global;

for (const rel of ['src/index.html', 'dist/index.html', 'docs/index.html']) {
  const html = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const tags = html.match(/<script\b[^>]*\bsrc\s*=[^>]*>/gi) || [];

  runTest(`${rel}: external scripts are pinned with SRI`, () => {
    const external = tags.filter((t) => /\bsrc\s*=\s*["']?(https?:)?\/\//i.test(t));
    assert.ok(external.length > 0, 'expected at least one external script');
    for (const tag of external) {
      assert.match(tag, /\bintegrity\s*=\s*["']sha(256|384|512)-[A-Za-z0-9+/=]+["']/, `missing integrity: ${tag}`);
      assert.match(tag, /\bcrossorigin\s*=\s*["']anonymous["']/, `missing crossorigin: ${tag}`);
    }
  });
}
