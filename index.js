#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { parseFile, getFlakyTests } = require('./parser.js');

const args = process.argv.slice(2);
const isMarkdown = args.includes('--markdown');
const filePath = args.find(arg => !arg.startsWith('-'));

if (args.includes('--help') || args.includes('-h') || !filePath) {
  console.log(`
\x1b[36mci-doctor\x1b[0m - Detect flaky tests in your CI pipelines

\x1b[33mUsage:\x1b[0m
  ci-doctor <path-to-log-file> [--markdown]

\x1b[33mOptions:\x1b[0m
  --markdown   Output the report in Markdown format

\x1b[33mExample:\x1b[0m
  ci-doctor real-gh-log.json --markdown
  `);
  process.exit(0);
}

const fullPath = path.resolve(process.cwd(), filePath);
if (!fs.existsSync(fullPath)) {
  console.log(`\x1b[31m❌ File not found: ${filePath}\x1b[0m`);
  process.exit(1);
}

let results;
try {
  results = parseFile(fullPath);
} catch (e) {
  console.log(`\x1b[31m❌ ${e.message}\x1b[0m`);
  process.exit(1);
}

const flakyTests = getFlakyTests(results);

if (isMarkdown) {
  console.log('## 🩺 CI-Doctor Report\n');
  if (flakyTests.length === 0) {
    console.log('✅ No flaky tests detected!');
  } else {
    flakyTests.forEach(t => {
      console.log(`- 🚨 **FLAKY:** \`${t.testName}\` (Passed: ${t.pass}, Failed: ${t.fail})`);
    });
    console.log(`\n**Found ${flakyTests.length} flaky test(s). Please investigate.**`);
  }
} else {
  console.log('\n🩺 \x1b[36mCI-Doctor Report\x1b[0m\n===================');
  if (flakyTests.length === 0) {
    console.log('\x1b[32m✅ No flaky tests detected!\x1b[0m');
  } else {
    flakyTests.forEach(t => {
      console.log(`\x1b[31m🚨 FLAKY:\x1b[0m ${t.testName}`);
      console.log(`   Passed: \x1b[32m${t.pass}\x1b[0m, Failed: \x1b[31m${t.fail}\x1b[0m`);
    });
    console.log(`\n\x1b[33mFound ${flakyTests.length} flaky test(s). Please investigate.\x1b[0m`);
  }
}
