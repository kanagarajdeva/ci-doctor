#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// 1. Get the file path from the terminal arguments
const filePath = process.argv[2];

if (!filePath) {
  console.log('❌ Please provide a log file path.');
  console.log('Usage: ci-doctor <path-to-log-file>');
  process.exit(1);
}

// 2. Read the file
const fullPath = path.resolve(process.cwd(), filePath);
if (!fs.existsSync(fullPath)) {
  console.log(`❌ File not found: ${filePath}`);
  process.exit(1);
}

const logContent = fs.readFileSync(fullPath, 'utf8');
const lines = logContent.split('\n');

// 3. Count passes and fails per test file
const results = {};

lines.forEach(line => {
  line = line.trim();
  if (line.startsWith('PASS ')) {
    const testName = line.replace('PASS ', '').trim();
    if (!results[testName]) results[testName] = { pass: 0, fail: 0 };
    results[testName].pass++;
  } else if (line.startsWith('FAIL ')) {
    const testName = line.replace('FAIL ', '').trim();
    if (!results[testName]) results[testName] = { pass: 0, fail: 0 };
    results[testName].fail++;
  }
});

// 4. Find flaky tests (tests that have BOTH passed and failed)
console.log('\n🩺 CI-Doctor Report\n===================');

let flakyCount = 0;

for (const [testName, stats] of Object.entries(results)) {
  const totalRuns = stats.pass + stats.fail;
  
  if (stats.fail > 0 && stats.pass > 0) {
    console.log(`🚨 FLAKY: ${testName}`);
    console.log(`   Passed: ${stats.pass}, Failed: ${stats.fail} (out of ${totalRuns} runs)`);
    flakyCount++;
  }
}

if (flakyCount === 0) {
  console.log('✅ No flaky tests detected!');
} else {
  console.log(`\nFound ${flakyCount} flaky test(s). Please investigate.`);
}
