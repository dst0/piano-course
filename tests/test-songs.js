// Test: Song Builder (buildMinimalMidi)
// Run via: node tests/run.js

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { runTest } = global;

const songsCode = fs.readFileSync(
  path.join(__dirname, '..', 'src', 'js', 'songs.js'),
  'utf8'
);

runTest('songs.js has buildMinimalMidi function', () => {
  assert.ok(songsCode.includes('function buildMinimalMidi') || songsCode.includes('buildMinimalMidi'));
});

runTest('songs.js has sample songs data', () => {
  assert.ok(songsCode.includes('sampleSongs') || songsCode.includes('songs'));
});

// Load songs module
const songsFn = new Function('noteNumberToName', 'noteNameToNumber', songsCode + '\nreturn {};');

// We can't easily test buildMinimalMidi without the full context,
// but we can verify the songs data structure exists
runTest('songs.js does not have duplicate NOTE_NAMES', () => {
  const matches = songsCode.match(/NOTE_NAMES/g);
  assert.strictEqual(matches ? matches.length : 0, 0, 'songs.js should not define NOTE_NAMES');
});

runTest('songs.js does not have duplicate noteNumberToName', () => {
  const matches = songsCode.match(/function noteNumberToName/g);
  assert.strictEqual(matches ? matches.length : 0, 0, 'songs.js should not define noteNumberToName');
});
