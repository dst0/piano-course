// Test: MIDI Parser — conversion functions and binary parsing
// Run via: node tests/run.js

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { noteNumberToName, noteNameToNumber, NOTE_NAMES } = require('./test-midi-parser-helpers.js');

// Verify the source file has the expected constants
const midiParserCode = fs.readFileSync(
  path.join(__dirname, '..', 'src', 'js', 'midi-parser.js'),
  'utf8'
);
assert.ok(midiParserCode.includes("NOTE_NAMES = ['C', 'C#', 'D'"), 'midi-parser.js has NOTE_NAMES');
assert.ok(midiParserCode.includes('class MidiParser'), 'midi-parser.js has MidiParser class');
assert.ok(midiParserCode.includes('MThd'), 'midi-parser.js reads MIDI header');

// --- noteNumberToName tests ---
runTest('noteNumberToName: C4 (60) -> "C4"', () => {
  assert.strictEqual(noteNumberToName(60), 'C4');
});

runTest('noteNumberToName: A4 (69) -> "A4"', () => {
  assert.strictEqual(noteNumberToName(69), 'A4');
});

runTest('noteNumberToName: C3 (48) -> "C3"', () => {
  assert.strictEqual(noteNumberToName(48), 'C3');
});

runTest('noteNumberToName: C5 (72) -> "C5"', () => {
  assert.strictEqual(noteNumberToName(72), 'C5');
});

runTest('noteNumberToName: G4 (67) -> "G4"', () => {
  assert.strictEqual(noteNumberToName(67), 'G4');
});

runTest('noteNumberToName: F#4 (66) -> "F#4"', () => {
  assert.strictEqual(noteNumberToName(66), 'F#4');
});

runTest('noteNumberToName: B2 (47) -> "B2"', () => {
  assert.strictEqual(noteNumberToName(47), 'B2');
});

// --- noteNameToNumber tests ---
runTest('noteNameToNumber: "C4" -> 60', () => {
  assert.strictEqual(noteNameToNumber('C4'), 60);
});

runTest('noteNameToNumber: "A4" -> 69', () => {
  assert.strictEqual(noteNameToNumber('A4'), 69);
});

runTest('noteNameToNumber: "F#4" -> 66', () => {
  assert.strictEqual(noteNameToNumber('F#4'), 66);
});

runTest('noteNameToNumber: "C-1" -> 0', () => {
  assert.strictEqual(noteNameToNumber('C-1'), 0);
});

runTest('noteNameToNumber: invalid -> null', () => {
  assert.strictEqual(noteNameToNumber('X4'), null);
});

// --- NOTE_NAMES tests ---
runTest('NOTE_NAMES has 12 entries', () => {
  assert.strictEqual(NOTE_NAMES.length, 12);
});

runTest('NOTE_NAMES order is correct', () => {
  assert.deepStrictEqual(NOTE_NAMES, ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']);
});

// --- Roundtrip ---
runTest('roundtrip: noteNumberToName then noteNameToNumber is identity (48-84)', () => {
  for (let n = 48; n <= 84; n++) {
    const name = noteNumberToName(n);
    const back = noteNameToNumber(name);
    assert.strictEqual(back, n, `roundtrip failed for ${n} -> ${name} -> ${back}`);
  }
});

// --- MidiParser binary tests ---
// Build a minimal Standard MIDI File in memory
function buildMinimalMidi() {
  const header = Buffer.from([
    0x4d, 0x54, 0x68, 0x64, // "MThd"
    0x00, 0x00, 0x00, 0x06, // length = 6
    0x00, 0x00,              // format = 0
    0x00, 0x01,              // numTracks = 1
    0x01, 0xe0,              // timeDivision = 480
  ]);

  const trackEvents = Buffer.from([
    0x00,              // delta = 0
    0x90, 0x3C, 0x64, // Note On C4(60) vel 100
    0x83, 0x60,        // delta = 480 (varlen: 0x83 0x60)
    0x80, 0x3C, 0x00, // Note Off C4
  ]);

  const track = Buffer.concat([
    Buffer.from([0x4d, 0x54, 0x72, 0x6b]), // "MTrk"
    Buffer.from([0x00, 0x00, 0x00, trackEvents.length]),
    trackEvents,
  ]);

  return Buffer.concat([header, track]);
}

// Load MidiParser class — the source uses `new Uint8Array(data)` so we pass the raw buffer
const midiParserFn = new Function(midiParserCode + '\nreturn { MidiParser, noteNumberToName, noteNameToNumber };');
const { MidiParser } = midiParserFn();

runTest('MidiParser: parse minimal SMF header', () => {
  const midi = buildMinimalMidi();
  const result = MidiParser.parse(new Uint8Array(midi));
  assert.strictEqual(result.header.format, 0);
  assert.strictEqual(result.header.numTracks, 1);
  assert.strictEqual(result.header.timeDivision, 480);
});

runTest('MidiParser: parse minimal SMF notes', () => {
  const midi = buildMinimalMidi();
  const result = MidiParser.parse(new Uint8Array(midi));
  assert.ok(result.notes.length >= 1, 'should have at least 1 note');
  assert.strictEqual(result.notes[0].note, 60, 'first note should be C4 (60)');
});

runTest('MidiParser: parse minimal SMF tempo defaults to 120 BPM', () => {
  const midi = buildMinimalMidi();
  const result = MidiParser.parse(new Uint8Array(midi));
  assert.strictEqual(result.tempo.bpm, 120);
});

runTest('MidiParser: parse minimal SMF time signature defaults to 4/4', () => {
  const midi = buildMinimalMidi();
  const result = MidiParser.parse(new Uint8Array(midi));
  assert.strictEqual(result.timeSignature.numerator, 4);
  assert.strictEqual(result.timeSignature.denominator, 4);
});
