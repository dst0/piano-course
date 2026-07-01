// Test: Difficulty Engine
// Run via: node tests/run.js

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { runTest } = global;

const difficultyCode = fs.readFileSync(
  path.join(__dirname, '..', 'src', 'js', 'difficulty-engine.js'),
  'utf8'
);

runTest('difficulty-engine.js exports DifficultyEngine', () => {
  assert.ok(difficultyCode.includes('class DifficultyEngine'));
});

runTest('difficulty-engine.js has score method', () => {
  assert.ok(difficultyCode.includes('static score(song)') || difficultyCode.includes('score(song)'));
});

runTest('difficulty-engine.js has scoreToLevel', () => {
  assert.ok(difficultyCode.includes('scoreToLevel'));
});

// Load the DifficultyEngine class
const diffFn = new Function(difficultyCode + '\nreturn { DifficultyEngine };');
const { DifficultyEngine } = diffFn();

function mockSong(notes, bpm = 120) {
  return {
    notes: notes.map((note, i) => ({
      note, startTime: i * 480, endTime: (i + 1) * 480, duration: 480, velocity: 100,
    })),
    tempo: { bpm },
  };
}

// --- score ---
runTest('DifficultyEngine.score returns object with total, level, concepts', () => {
  const song = mockSong([60, 62, 64]);
  const result = DifficultyEngine.score(song);
  assert.ok(typeof result.total === 'number');
  assert.ok(typeof result.level === 'number');
  assert.ok(Array.isArray(result.concepts));
});

runTest('DifficultyEngine.score returns 0 for empty song', () => {
  const result = DifficultyEngine.score(mockSong([]));
  assert.strictEqual(result.total, 0);
  assert.strictEqual(result.level, 1);
});

runTest('DifficultyEngine.score total is 0-100', () => {
  const result = DifficultyEngine.score(mockSong([60, 62, 64, 65, 67]));
  assert.ok(result.total >= 0 && result.total <= 100);
});

runTest('DifficultyEngine.score level is 1-5', () => {
  const result = DifficultyEngine.score(mockSong([60, 62, 64, 65, 67]));
  assert.ok(result.level >= 1 && result.level <= 5);
});

runTest('DifficultyEngine.score identifies singleNotes concept for non-empty song', () => {
  const result = DifficultyEngine.score(mockSong([60, 62]));
  assert.ok(result.concepts.includes('singleNotes'));
});

// --- scoreToLevel ---
runTest('scoreToLevel: 0 -> 1', () => {
  assert.strictEqual(DifficultyEngine.scoreToLevel(0), 1);
});

runTest('scoreToLevel: 20 -> 1', () => {
  assert.strictEqual(DifficultyEngine.scoreToLevel(20), 1);
});

runTest('scoreToLevel: 30 -> 2', () => {
  assert.strictEqual(DifficultyEngine.scoreToLevel(30), 2);
});

runTest('scoreToLevel: 80 -> 5', () => {
  assert.strictEqual(DifficultyEngine.scoreToLevel(80), 5);
});

// --- calculateNoteRange ---
runTest('calculateNoteRange: narrow range scores low', () => {
  const { score } = DifficultyEngine.calculateNoteRange(mockSong([60, 61, 62]).notes);
  assert.ok(score <= 25, 'narrow range should score <= 25');
});

runTest('calculateNoteRange: wide range scores high', () => {
  const { score } = DifficultyEngine.calculateNoteRange(mockSong([48, 60, 72, 84]).notes);
  assert.ok(score > 50, 'wide range should score > 50');
});

// --- calculateTempoDifficulty ---
runTest('calculateTempoDifficulty: slow tempo scores low', () => {
  const { score } = DifficultyEngine.calculateTempoDifficulty({ bpm: 60 });
  assert.ok(score <= 20);
});

runTest('calculateTempoDifficulty: fast tempo scores high', () => {
  const { score } = DifficultyEngine.calculateTempoDifficulty({ bpm: 160 });
  assert.ok(score >= 80);
});
