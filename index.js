#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// 0. Handle --help, -h, or no arguments
if (!process.argv[2] || process.argv[2] === '--help' || process.argv[2] === '-h') {
  console.log(`
\x1b[36mci-doctor\x1b[0m - Detect flaky tests in your CI pipelines

\x1b[33mUsage:\x1b[0m
  ci-doctor <path-to-log-file>

\x1b[33mSupported formats:\x1b[0m
  .txt  - Simple PASS/FAIL text logs
  .json - Structured JSON logs (e.g., GitHub Actions)

\x1b[33mExample:\x1b[0m
  ci-doctor sample-github-log.json
  `);
  process.exit(0);
}

const filePath = process.argv[2];

const fullPath = path.resolve(process.cwd(), filePath);
if (!fs.existsSync(fullPath)) {
  console.log(`\x1b[31m❌ File not found: ${filePath}\x1b[0m`);
  process.exit(1);
}

const fileContent = fs.readFileSync(fullPath, 'utf8');
const results = {};

function recordResult(testName, status) {
  if (!results[testName]) results[testName] = { pass: 0, fail: 0 };
  if (status === 'PASS') results[testName].pass++;
  if (status === 'FAIL') results[testName].fail++;
}

if (filePath.endsWith('.json')) {
  try {
    const jsonData = JSON.parse(fileContent);
    jsonData.forEach(item => recordResult(item.file, item.status));
  } catch (e) {
    console.log('\x1b[31m❌ Failed to parse JSON file. Is it valid?\x1b[0m');
    process.exit(1);
  }
} else {
  const lines = fileContent.split('\n');
  lines.forEach(line => {
    line = line.trim();
    if (line.startsWith('PASS ')) recordResult(line.replace('PASS ', '').trim(), 'PASS');
    if (line.startsWith('FAIL ')) recordResult(line.replace('FAIL ', '').trim(), 'FAIL');
  });
}

console.log('\n🩺 \x1b[36mCI-Doctor Report\x1b[0m\n===================');

let flakyCount = 0;

for (const [testName, stats] of Object.entries(results)) {
  const totalRuns = stats.pass + stats.fail;
  if (stats.fail > 0 && stats.pass > 0) {
    console.log(`\x1b[31m🚨 FLAKY:\x1b[0m ${testName}`);
    console.log(`   Passed: \x1b[32m${stats.pass}\x1b[0m, Failed: \x1b[31m${stats.fail}\x1b[0m (out of ${totalRuns} runs)`);
    flakyCount++;
  }
}

if (flakyCount === 0) {
  console.log('\x1b[32m✅ No flaky tests detected!\x1b[0m');
} else {
  console.log(`\n\x1b[33mFound ${flakyCount} flaky test(s). Please investigate.\x1b[0m`);
}
