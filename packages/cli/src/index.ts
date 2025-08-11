#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { initRepo, addPrompt, listPrompts, showPrompt, diffPrompts, checkoutPrompt, abTestCreate, abTestRecord, getHistory, tagPrompt, listTags, revertPrompt } from '@prompt-vc/core';

const program = new Command();
program
  .name('promptvc')
  .description('Git-style prompt version control')
  .version('0.1.0');

program.command('init')
  .description('Initialize a promptvc repository in the current directory')
  .action(async () => {
    const paths = await initRepo();
    console.log(chalk.green(`Initialized .promptvc at ${paths.repoRoot}`));
  });

program.command('add')
  .argument('<file>', 'Prompt file path')
  .description('Add/update a prompt file to the store and index')
  .action(async (file) => {
    const entry = await addPrompt(file);
    console.log(chalk.green(`Added ${entry.path}`));
    console.log(entry.id);
  });

program.command('list')
  .description('List tracked prompts')
  .action(async () => {
    const items = await listPrompts();
    for (const p of items) console.log(`${p.id.slice(0,8)}  ${p.path}`);
  });

program.command('show')
  .argument('<idOrPath>', 'Prompt id (prefix) or path')
  .description('Show prompt content')
  .action(async (idOrPath) => {
    const p = await showPrompt(idOrPath);
    console.log(chalk.cyan(`id: ${p.id}`));
    console.log(chalk.cyan(`path: ${p.path}`));
    console.log('');
    process.stdout.write(p.content);
  });

program.command('diff')
  .argument('<a>', 'Left id/path')
  .argument('<b>', 'Right id/path')
  .description('Diff two prompts')
  .action(async (a, b) => {
    const parts = await diffPrompts(a, b);
    for (const part of parts) {
      const v = part.value.replace(/\n$/,'');
      if (part.added) console.log(chalk.green(`+ ${v}`));
      else if (part.removed) console.log(chalk.red(`- ${v}`));
      else console.log(`  ${v}`);
    }
  });

program.command('checkout')
  .argument('<idOrPath>', 'Prompt id/path')
  .description('Write a version to working tree by path')
  .action(async (idOrPath) => {
    const out = await checkoutPrompt(idOrPath);
    console.log(chalk.green(`Wrote ${out}`));
  });

program.command('log')
  .argument('[path]', 'Prompt file path (optional)')
  .description('Show prompt change history (newest first)')
  .action(async (path?: string) => {
    const entries = await getHistory(path);
    for (const e of entries) console.log(`${e.createdAt}  ${e.id.slice(0,8)}  ${e.path}`);
  });

program.command('tag')
  .argument('<tag>', 'Tag name')
  .argument('<idOrPath>', 'Prompt id or path')
  .description('Tag a prompt version with a human-friendly name')
  .action(async (tag, idOrPath) => {
    const res = await tagPrompt(tag, idOrPath);
    console.log(chalk.green(`${tag} -> ${res.id}`));
  });

program.command('tags')
  .description('List tags')
  .action(async () => {
    const tags = await listTags();
    for (const [k,v] of Object.entries(tags)) console.log(`${k} -> ${v.slice(0,8)}`);
  });

program.command('revert')
  .argument('<path>', 'Prompt file path to overwrite')
  .argument('<target>', 'id prefix, path, or tag to revert to')
  .description('Revert a prompt file to a specific version')
  .action(async (path, target) => {
    const e = await revertPrompt(path, target);
    console.log(chalk.green(`Reverted ${e.path} -> ${e.id}`));
  });

program.command('abtest:create')
  .argument('<a>', 'Prompt file A')
  .argument('<b>', 'Prompt file B')
  .description('Create an A/B test between two prompt files')
  .action(async (a, b) => {
    const test = await abTestCreate(a, b);
    console.log(chalk.green(`A/B test ${test.id}`));
  });

program.command('abtest:record')
  .argument('<testId>', 'A/B test id')
  .argument('<variant>', 'a or b')
  .argument('<outcome>', 'numeric outcome (e.g., conversion=1, no-conversion=0)')
  .description('Record an outcome for an A/B test variant')
  .action(async (testId, variant, outcome) => {
    const t = await abTestRecord(testId, variant as any, Number(outcome));
    console.log(chalk.green(`Recorded. ${t.results.length} total.`));
  });

program.parseAsync(process.argv);
