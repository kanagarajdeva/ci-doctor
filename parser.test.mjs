import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { recordResult, parseTestOutput, getFlakyTests } = require('./parser.js');

describe('ci-doctor parser', () => {
  it('should record results correctly', () => {
    const results = {};
    recordResult(results, 'test.js', 'PASS');
    recordResult(results, 'test.js', 'FAIL');
    expect(results['test.js']).toEqual({ pass: 1, fail: 1 });
  });

  it('should parse raw text output', () => {
    const results = {};
    const output = 'PASS test/a.js\nFAIL test/b.js\nPASS test/a.js';
    parseTestOutput(results, output);
    expect(results['test/a.js']).toEqual({ pass: 2, fail: 0 });
    expect(results['test/b.js']).toEqual({ pass: 0, fail: 1 });
  });

  it('should detect flaky tests', () => {
    const results = {
      'test/flaky.js': { pass: 2, fail: 1 },
      'test/stable.js': { pass: 5, fail: 0 },
      'test/broken.js': { pass: 0, fail: 4 },
    };
    const flaky = getFlakyTests(results);
    expect(flaky.length).toBe(1);
    expect(flaky[0].testName).toBe('test/flaky.js');
  });
});
