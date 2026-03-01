#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { scanAction } from './commands/scan';
import { suggestAction } from './commands/suggest';

const program = new Command();

program
  .name('deprisk')
  .description('A CLI tool to identify and mitigate dependency risk in Node.js projects.')
  .version('0.1.0');

program
  .command('scan')
  .description('Analyze your project dependencies for risk factors like maintenance and trends.')
  .argument('[path]', 'Path to project directory', '.')
  .option('--json', 'Output results in JSON format')
  .action(scanAction);

program
  .command('suggest')
  .description('Suggest modern alternatives for declining packages.')
  .argument('[path]', 'Path to project directory', '.')
  .action(suggestAction);

program.parse(process.argv);
