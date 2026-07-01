#!/usr/bin/env node
// Build script: bundles all JS and CSS into a single standalone HTML file
// Usage: node build.js

const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
const OUT = path.join(__dirname, 'dist');

// JS files in dependency order
const JS_FILES = [
    'js/midi-parser.js',
    'js/difficulty-engine.js',
    'js/synth.js',
    'js/songs.js',
    'js/activities.js',
    'js/app.js',
];

function read(p) {
    return fs.readFileSync(path.join(SRC, p), 'utf8');
}

function build() {
    // Read HTML template
    let html = read('index.html');

    // Inline CSS
    const css = read('css/main.css');
    html = html.replace('/* INLINE_CSS_PLACEHOLDER */', css);

    // Inline JS in dependency order
    const jsParts = JS_FILES.map(f => {
        const content = read(f);
        return `\n// ---- ${f} ----\n${content}`;
    });
    const bundledJs = jsParts.join('\n\n');
    html = html.replace('/* INLINE_JS_PLACEHOLDER */', bundledJs);

    // Ensure output directory exists
    if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

    fs.writeFileSync(path.join(OUT, 'index.html'), html, 'utf8');

    // Also copy to docs/ for GitHub Pages
    const DOCS = path.join(__dirname, 'docs');
    if (!fs.existsSync(DOCS)) fs.mkdirSync(DOCS, { recursive: true });
    fs.writeFileSync(path.join(DOCS, 'index.html'), html, 'utf8');
    // Ensure .nojekyll exists
    if (!fs.existsSync(path.join(DOCS, '.nojekyll'))) {
        fs.writeFileSync(path.join(DOCS, '.nojekyll'), '', 'utf8');
    }

    const size = Math.round(html.length / 1024);
    console.log(`✓ Built dist/index.html (${size} KB)`);
    console.log(`✓ Deployed to docs/index.html for GitHub Pages`);
}

try {
    build();
} catch (err) {
    console.error('Build failed:', err.message);
    process.exit(1);
}
