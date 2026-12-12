#!/usr/bin/env node
// Test runner for piano-course
// Usage: node tests/run.js

const assert = require('assert');
const path = require('path');

let passed = 0;
let failed = 0;
const failures = [];

function runTest(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    failures.push({ name, error: err.message });
    console.log(`  ✗ ${name}`);
    console.log(`    ${err.message}`);
  }
}

// Expose runTest globally so test files can call it
global.runTest = runTest;

function runSuite(title, testsPath) {
  console.log(`\n${title}`);
  require(testsPath);
}

// Load test suites
runSuite('MIDI Parser', path.join(__dirname, 'test-midi-parser.js'));
runSuite('Activities', path.join(__dirname, 'test-activities.js'));
runSuite('Difficulty Engine', path.join(__dirname, 'test-difficulty.js'));
runSuite('Song Builder', path.join(__dirname, 'test-songs.js'));
runSuite('Subresource Integrity', path.join(__dirname, 'test-sri.js'));

// Summary
console.log('\n' + '='.repeat(50));
console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
if (failed > 0) {
  console.log('\nFailures:');
  for (const { name, error } of failures) {
    console.log(`  - ${name}: ${error}`);
  }
  process.exit(1);
} else {
  console.log('\nAll tests passed! ✓');
}
