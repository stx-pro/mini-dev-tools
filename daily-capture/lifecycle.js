(function registerDailyAuraCycle(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DailyAuraCycle = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';

  const DAY30_EVALUATIONS = [5, 10, 15, 20, 25, 30];

  function cycleDay(programDay) {
    return ((programDay - 1) % 7) + 1;
  }

  function cycleNumber(programDay) {
    return Math.ceil(programDay / 7);
  }

  function capturedWorkdays(programDay) {
    return programDay - Math.floor(programDay / 7);
  }

  function archiveBlock(captureDays) {
    return Math.floor(captureDays / 24);
  }

  function evaluationScore(usage, focus, reuse) {
    return Math.round(((Number(usage) + Number(focus) + Number(reuse)) / 15) * 100);
  }

  function readinessScore(evaluations, programDay) {
    const expected = DAY30_EVALUATIONS.filter((day) => day <= programDay);
    if (!expected.length) return null;
    const total = expected.reduce((sum, day) => {
      const match = evaluations.find((item) => Number(item.program_day) === day);
      return sum + (match ? Number(match.score_percent) : 0);
    }, 0);
    return Math.round(total / expected.length);
  }

  return {
    DAY30_EVALUATIONS,
    cycleDay,
    cycleNumber,
    capturedWorkdays,
    archiveBlock,
    evaluationScore,
    readinessScore
  };
});
