#!/usr/bin/env node
'use strict';

const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const TEMPLATES = {
  basic: 'Node.js agent with ATXP tools (recommended)',
  cloudflare: 'Cloudflare Worker agent with ATXP tools',
};

const GREEN = '\x1b[32m';
const CYAN = '\x1b[36m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';

function log(msg) { process.stdout.write(msg + '\n'); }
function ok(msg) { log(`${GREEN}✓${RESET} ${msg}`); }
function info(msg) { log(`${CYAN}→${RESET} ${msg}`); }
function bold(msg) { log(`${BOLD}${msg}${RESET}`); }

async function prompt(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(question, answer => { rl.close(); resolve(answer.trim()); });
  });
}

async function main() {
  log('');
  bold('  create-atxp-agent');
  log(`  ${DIM}Give your AI agent identity, wallet, email, and 100+ tools${RESET}`);
  log('');

  // Project name
  let projectName = process.argv[2];
  if (!projectName) {
    projectName = await prompt(`  Project name ${DIM}(my-agent)${RESET}: `);
    if (!projectName) projectName = 'my-agent';
  }

  // Template choice
  log('');
  log('  Pick a template:');
  log(`  ${BOLD}1${RESET}  ${TEMPLATES.basic}`);
  log(`  ${BOLD}2${RESET}  ${TEMPLATES.cloudflare}`);
  log('');
  const templateChoice = await prompt('  Template (1): ');
  const template = templateChoice === '2' ? 'cloudflare' : 'basic';

  const targetDir = path.resolve(process.cwd(), projectName);

  if (fs.existsSync(targetDir)) {
    log(`\n  Error: directory '${projectName}' already exists.`);
    process.exit(1);
  }

  log('');
  info(`Creating ${BOLD}${projectName}${RESET} with template ${BOLD}${template}${RESET}...`);

  fs.mkdirSync(targetDir, { recursive: true });

  const templateDir = path.join(__dirname, '..', 'templates', template);
  copyDir(templateDir, targetDir, projectName);

  ok('Files created');

  // Install deps
  info('Installing dependencies...');
  const result = spawnSync('npm', ['install'], { cwd: targetDir, stdio: 'inherit' });
  if (result.status !== 0) {
    log('  Dependency install failed. Run npm install manually.');
  } else {
    ok('Dependencies installed');
  }

  log('');
  log('  ─────────────────────────────────────');
  bold('  Your agent is ready.');
  log('');
  log(`  ${DIM}Next steps:${RESET}`);
  log('');
  log(`  ${CYAN}1.${RESET} Register your agent (get wallet + email + $5 credits):`);
  log(`     ${BOLD}npx atxp agent register${RESET}`);
  log('');
  log(`  ${CYAN}2.${RESET} Set your connection string:`);
  log(`     ${BOLD}export ATXP_CONNECTION=<your-connection-string>${RESET}`);
  log('');
  log(`  ${CYAN}3.${RESET} Run your agent:`);
  log(`     ${BOLD}cd ${projectName} && npm start${RESET}`);
  log('');
  log(`  ${DIM}Docs: https://docs.atxp.ai${RESET}`);
  log(`  ${DIM}GitHub: https://github.com/lamira-the-human/atxp-agent-quickstart${RESET}`);
  log('');
}

function copyDir(src, dest, projectName) {
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyDir(srcPath, destPath, projectName);
    } else {
      let content = fs.readFileSync(srcPath, 'utf-8');
      content = content.replace(/{{PROJECT_NAME}}/g, projectName);
      fs.writeFileSync(destPath, content);
    }
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
