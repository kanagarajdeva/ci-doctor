const fs = require('fs');

function recordResult(results, testName, status) {
  if (!results[testName]) results[testName] = { pass: 0, fail: 0 };
  if (status === 'PASS') results[testName].pass++;
  if (status === 'FAIL') results[testName].fail++;
}

function parseTestOutput(results, output) {
  const lines = output.split('\n');
  lines.forEach(line => {
    line = line.trim();
    if (line.startsWith('PASS ')) recordResult(results, line.replace('PASS ', '').trim(), 'PASS');
    if (line.startsWith('FAIL ')) recordResult(results, line.replace('FAIL ', '').trim(), 'FAIL');
  });
}

function parseFile(filePath) {
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const results = {};

  if (filePath.endsWith('.json')) {
    try {
      const data = JSON.parse(fileContent);
      if (data.workflow_runs && Array.isArray(data.workflow_runs)) {
        data.workflow_runs.forEach(run => {
          if (run.jobs) {
            run.jobs.forEach(job => {
              if (job.steps) {
                job.steps.forEach(step => {
                  if (step.output) parseTestOutput(results, step.output);
                });
              }
            });
          }
        });
      } else if (Array.isArray(data)) {
        data.forEach(item => recordResult(results, item.file, item.status));
      } else {
        throw new Error('Unknown JSON structure');
      }
    } catch (e) {
      throw new Error('Failed to parse JSON file');
    }
  } else {
    parseTestOutput(results, fileContent);
  }

  return results;
}

function getFlakyTests(results) {
  const flaky = [];
  for (const [testName, stats] of Object.entries(results)) {
    if (stats.fail > 0 && stats.pass > 0) {
      flaky.push({ testName, ...stats, totalRuns: stats.pass + stats.fail });
    }
  }
  return flaky;
}

module.exports = { parseFile, getFlakyTests, recordResult, parseTestOutput };
