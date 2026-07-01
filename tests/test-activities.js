// Test: Activity Engine
// Run via: node tests/run.js

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { runTest } = global;
const { noteNumberToName } = require('./test-midi-parser-helpers.js');

const activitiesCode = fs.readFileSync(
  path.join(__dirname, '..', 'src', 'js', 'activities.js'),
  'utf8'
);

// --- Structural checks ---
runTest('activities.js exports ActivityEngine class', () => {
  assert.ok(activitiesCode.includes('class ActivityEngine'));
});

runTest('activities.js has createNoteRecognition', () => {
  assert.ok(activitiesCode.includes('createNoteRecognition'));
});

runTest('activities.js has createRhythmPractice', () => {
  assert.ok(activitiesCode.includes('createRhythmPractice'));
});

runTest('activities.js has createSightReading', () => {
  assert.ok(activitiesCode.includes('createSightReading'));
});

runTest('activities.js has createPlayAlong', () => {
  assert.ok(activitiesCode.includes('createPlayAlong'));
});

// --- Functional tests — load the module with deps injected ---
const activitiesFn = new Function(
  'noteNumberToName', 'NOTE_NAMES',
  activitiesCode + '\nreturn { ActivityEngine };'
);
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const { ActivityEngine } = activitiesFn(noteNumberToName, NOTE_NAMES);

// Mock song data
function mockSong(notes) {
  return {
    notes: notes.map((note, i) => ({ note, startTime: i * 480, endTime: (i + 1) * 480, duration: 480, velocity: 100 })),
    header: { timeDivision: 480 },
    tempo: { bpm: 120 },
  };
}

// --- generateActivities ---
runTest('generateActivities returns array of activities', () => {
  const song = mockSong([60, 62, 64]);
  const activities = ActivityEngine.generateActivities(song);
  assert.ok(Array.isArray(activities));
  assert.ok(activities.length >= 3, 'at least 3 activities');
});

runTest('generateActivities returns empty array for empty song', () => {
  const song = mockSong([]);
  const activities = ActivityEngine.generateActivities(song);
  assert.strictEqual(activities.length, 0);
});

// --- createNoteRecognition ---
runTest('createNoteRecognition returns correct structure', () => {
  const song = mockSong([60, 62, 64]);
  const activity = ActivityEngine.createNoteRecognition(song);
  assert.strictEqual(activity.id, 'note-recognition');
  assert.strictEqual(activity.name, 'Note Recognition');
  assert.ok(Array.isArray(activity.steps));
  assert.strictEqual(activity.totalSteps, activity.steps.length);
});

runTest('createNoteRecognition steps have targetNote and targetName', () => {
  const song = mockSong([60, 62, 64]);
  const activity = ActivityEngine.createNoteRecognition(song);
  for (const step of activity.steps) {
    assert.ok(typeof step.targetNote === 'number');
    assert.ok(typeof step.targetName === 'string');
    assert.strictEqual(step.targetName, noteNumberToName(step.targetNote));
  }
});

// --- createRhythmPractice ---
runTest('createRhythmPractice returns correct structure', () => {
  const song = mockSong([60, 62, 64, 65, 67]);
  const activity = ActivityEngine.createRhythmPractice(song);
  assert.strictEqual(activity.id, 'rhythm-practice');
  assert.ok(Array.isArray(activity.steps));
});

runTest('createRhythmPractice groups notes into steps', () => {
  const song = mockSong([60, 62, 64, 65, 67, 69, 71, 72]);
  const activity = ActivityEngine.createRhythmPractice(song);
  for (const step of activity.steps) {
    assert.ok(Array.isArray(step.notes));
    assert.ok(step.notes.length <= 4, 'max 4 notes per group');
  }
});

// --- createSightReading ---
runTest('createSightReading returns correct structure', () => {
  const song = mockSong([60, 62, 64]);
  const activity = ActivityEngine.createSightReading(song);
  assert.strictEqual(activity.id, 'sight-reading');
  assert.ok(Array.isArray(activity.steps));
});

runTest('createSightReading steps have options with correct answer', () => {
  const song = mockSong([60, 62, 64]);
  const activity = ActivityEngine.createSightReading(song);
  for (const step of activity.steps) {
    assert.ok(Array.isArray(step.options));
    assert.ok(step.options.length >= 2);
    assert.ok(step.options.includes(step.targetName));
  }
});

// --- createPlayAlong ---
runTest('createPlayAlong returns correct structure', () => {
  const song = mockSong([60, 62, 64, 65]);
  const activity = ActivityEngine.createPlayAlong(song);
  assert.strictEqual(activity.id, 'play-along');
  assert.ok(Array.isArray(activity.steps));
  assert.strictEqual(activity.totalSteps, song.notes.length);
});
