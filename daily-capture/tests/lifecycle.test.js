'use strict';

const assert = require('node:assert/strict');
const cycle = require('../lifecycle.js');

assert.equal(cycle.cycleDay(1), 1);
assert.equal(cycle.cycleDay(7), 7);
assert.equal(cycle.cycleDay(8), 1);
assert.equal(cycle.cycleNumber(42), 6);

assert.equal(cycle.capturedWorkdays(6), 6);
assert.equal(cycle.capturedWorkdays(7), 6);
assert.equal(cycle.capturedWorkdays(27), 24);
assert.equal(cycle.capturedWorkdays(28), 24);
assert.equal(cycle.capturedWorkdays(42), 36);

assert.equal(cycle.archiveBlock(23), 0);
assert.equal(cycle.archiveBlock(24), 1);
assert.equal(cycle.archiveBlock(48), 2);

assert.equal(cycle.evaluationScore(3, 4, 5), 80);
assert.equal(cycle.readinessScore([], 4), null);
assert.equal(cycle.readinessScore([{ program_day: 5, score_percent: 100 }], 5), 100);
assert.equal(cycle.readinessScore([{ program_day: 5, score_percent: 100 }], 10), 50);
assert.equal(cycle.readinessScore([
  { program_day: 5, score_percent: 60 },
  { program_day: 10, score_percent: 70 },
  { program_day: 15, score_percent: 80 },
  { program_day: 20, score_percent: 90 },
  { program_day: 25, score_percent: 100 },
  { program_day: 30, score_percent: 80 }
], 30), 80);

console.log('lifecycle tests passed');
