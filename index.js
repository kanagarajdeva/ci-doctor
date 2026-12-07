#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Parse arguments
const args = process.argv.slice(2);
const isMarkdown = args.includes('--markdown');
const filePath = args.find(arg => !arg.startsWith('-'));

// Handle --help
if (args.includes('--help') || args.includes('-h') || !filePath) {
  console.log(`
\x1b[36mci-doctor\x1b[0m - Detect flaky tests in your CI pipelines

\x1b[33mUsage:\x1b[0m
  ci-doctor <path-to-log-file> [--markdown]

\x1b[33mOptions:\x1b[0m
  --markdown   Output the report in Markdown format (for GitHub PRs)

\x1b[33mSupported formats:\x1b[0m
  .txt  - Simple PASS/FAIL text logs
  .json - Structured JSON logs (e.g., GitHub Actions)

\x1b[33mExample:\x1b[0m
  ci-doctor sample-github-log.json
  ci-doctor real-gh-log.json --markdown
  `);
  process.exit(0);
}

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

function parseTestOutput(output) {
  const lines = output.split('\n');
  lines.forEach(line => {
    line = line.trim();
    if (line.startsWith('PASS ')) recordResult(line.replace('PASS ', '').trim(), 'PASS');
    if (line.startsWith('FAIL ')) recordResult(line.replace('FAIL ', '').trim(), 'FAIL');
  });
}

if (filePath.endsWith('.json')) {
  try {
    const data = JSON.parse(fileContent);
    if (data.workflow_runs && Array.isArray(data.workflow_runs)) {
      data.workflow_runs.forEach(run => {
        if (run.jobs) {
          run.jobs.forEach(job => {
            if (job.steps) {
              job.steps.forEach(step => {
                if (step.output) parseTestOutput(step.output);
              });
            }
          });
        }
      });
    } else if (Array.isArray(data)) {
      data.forEach(item => recordResult(item.file, item.status));
    } else {
      console.log('❌ Unknown JSON structure.');
      process.exit(1);
    }
  } catch (e) {
    console.log('❌ Failed to parse JSON file.');
    process.exit(1);
  }
} else {
  parseTestOutput(fileContent);
}

// --- OUTPUT GENERATION ---
let flakyCount = 0;
let output = '';

if (isMarkdown) {
  // Markdown output for PRs
  output += '## 🩺 CI-Doctor Report\n\n';
  for (const [testName, stats] of Object.entries(results)) {
    if (stats.fail > 0 && stats.pass > 0) {
      output += `- 🚨 **FLAKY:** \`${testName}\` (Passed: ${stats.pass}, Failed: ${stats.fail})\n`;
      flakyCount++;
    }
  }
  if (flakyCount === 0) {
    output += '✅ No flaky tests detected!\n';
  } else {
    output += `\n**Found ${flakyCount} flaky test(s). Please investigate.**\n`;
  }
} else {
  // Terminal colored output
  output += '\n🩺 \x1b[36mCI-Doctor Report\x1b[0m\n===================\n';
  for (const [testName, stats] of Object.entries(results)) {
    if (stats.fail > 0 && stats.pass > 0) {
      output += `\x1b[31m🚨 FLAKY:\x1b[0m ${testName}\n`;
      output += `   Passed: \x1b[32m${stats.pass}\x1b[0m, Failed: \x1b[31m${stats.fail}\x1b[0m\n`;
      flakyCount++;
    }
  }
  if (flakyCount === 0) {
    output += '\x1b[32m✅ No flaky tests detected!\x1b[0m\n';
  } else {
    output += `\n\x1b[33mFound ${flakyCount} flaky test(s). Please investigate.\x1b[0m\n`;
  }
}

console.log(output);
