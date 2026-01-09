#!/usr/bin/env node

/**
 * COMPASS - Personal Decision OS
 *
 * CLI Interface
 *
 * Commands:
 *   compass decide     - Start a new decision
 *   compass recall     - Search past decisions
 *   compass reflect    - View patterns and insights
 *   compass belief     - Manage beliefs/preferences
 *   compass status     - View pending decisions and stats
 *   compass quick      - Quick decision compression
 */

import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';

import {
  createDecision,
  recordChoice,
  analyzeDecision,
  findSimilarDecisions,
  compressDecision,
  markExecuted,
  addRetrospective,
} from '../core/decision.js';
import { createBelief, getBeliefsByCategory, updateBelief } from '../core/memory.js';
import { generateReflection, getWarningPatterns, getAllPatterns } from '../core/patterns.js';
import { checkGuardrails, getQuickHealthAdvice, recordHealthFix, listGuardrails } from '../core/guardrails.js';
import { getStats, getPendingDecisions, getAllDecisions, getActiveBeliefs, loadData } from '../storage/store.js';
import type { DecisionDomain, ReversibilityLevel, ImpactLevel, BeliefCategory } from '../types/index.js';

const program = new Command();

program
  .name('compass')
  .description('Personal Decision OS - Reduce thinking cost without reducing intelligence')
  .version('0.1.0');

// ============================================
// DECIDE COMMAND
// ============================================

program
  .command('decide')
  .alias('d')
  .description('Start a new decision')
  .option('-q, --quick', 'Quick decision mode (minimal input)')
  .action(async (options) => {
    console.log(chalk.cyan('\n🧭 COMPASS - New Decision\n'));

    if (options.quick) {
      await quickDecide();
      return;
    }

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'question',
        message: 'What decision are you facing?',
        validate: (input: string) => input.length > 0 || 'Please enter a question',
      },
      {
        type: 'input',
        name: 'context',
        message: 'Context (what led to this?):',
        default: '',
      },
      {
        type: 'list',
        name: 'domain',
        message: 'Domain:',
        choices: [
          { name: 'Career', value: 'career' },
          { name: 'Health', value: 'health' },
          { name: 'Relationships', value: 'relationships' },
          { name: 'Finance', value: 'finance' },
          { name: 'Learning', value: 'learning' },
          { name: 'Creative', value: 'creative' },
          { name: 'Daily', value: 'daily' },
          { name: 'Social', value: 'social' },
          { name: 'Travel', value: 'travel' },
          { name: 'Research', value: 'research' },
        ],
      },
      {
        type: 'list',
        name: 'reversibility',
        message: 'How reversible is this?',
        choices: [
          { name: 'One-way door (hard to undo)', value: 'one-way-door' },
          { name: 'Two-way door (can be undone with effort)', value: 'two-way-door' },
          { name: 'Easily reversible', value: 'easily-reversible' },
        ],
      },
      {
        type: 'list',
        name: 'impact',
        message: 'Potential impact:',
        choices: [
          { name: 'Life-changing', value: 'life-changing' },
          { name: 'Significant', value: 'significant' },
          { name: 'Moderate', value: 'moderate' },
          { name: 'Minor', value: 'minor' },
          { name: 'Trivial', value: 'trivial' },
        ],
      },
      {
        type: 'list',
        name: 'timeHorizon',
        message: 'Time horizon:',
        choices: ['immediate', 'this week', 'this month', 'this year', 'multi-year'],
      },
      {
        type: 'input',
        name: 'tags',
        message: 'Tags (comma-separated):',
        default: '',
      },
      {
        type: 'list',
        name: 'emotionalState',
        message: 'Current emotional state:',
        choices: [
          { name: 'Calm', value: 'calm' },
          { name: 'Anxious', value: 'anxious' },
          { name: 'Angry', value: 'angry' },
          { name: 'Excited', value: 'excited' },
          { name: 'Sad', value: 'sad' },
          { name: 'Skip', value: undefined },
        ],
      },
    ]);

    const tags = answers.tags
      .split(',')
      .map((t: string) => t.trim())
      .filter((t: string) => t.length > 0);

    // Create the decision
    const decision = createDecision({
      question: answers.question,
      context: answers.context,
      domain: answers.domain as DecisionDomain,
      reversibility: answers.reversibility as ReversibilityLevel,
      impact: answers.impact as ImpactLevel,
      timeHorizon: answers.timeHorizon,
      tags,
      emotionalState: answers.emotionalState,
    });

    // Analyze and show suggestions
    console.log(chalk.cyan('\n📊 Analysis\n'));

    const analysis = analyzeDecision(answers.question, answers.context);

    // Show guardrail check
    const guardrailCheck = checkGuardrails(decision, {
      emotionalState: answers.emotionalState,
    });

    if (!guardrailCheck.passed) {
      console.log(chalk.red.bold('⛔ GUARDRAILS TRIGGERED:\n'));
      guardrailCheck.warnings.forEach((w) => console.log(chalk.red(`  ${w}`)));
      console.log('');
    }

    // Show related decisions
    if (analysis.relatedDecisions.length > 0) {
      console.log(chalk.yellow('📚 Related past decisions:\n'));
      analysis.relatedDecisions.slice(0, 3).forEach((r) => {
        console.log(chalk.dim(`  [${r.timeSince}] `) + r.decision.question);
        if (r.decision.choice) {
          console.log(chalk.green(`    → Choice: ${r.decision.choice}`));
        }
        if (r.decision.outcome) {
          console.log(chalk.dim(`    → Outcome: ${r.decision.outcome}`));
        }
      });
      console.log('');
    }

    // Show relevant beliefs
    if (analysis.applicableBeliefs.length > 0) {
      console.log(chalk.magenta('💡 Relevant beliefs:\n'));
      analysis.applicableBeliefs.slice(0, 3).forEach((b) => {
        console.log(`  • ${b.statement}`);
      });
      console.log('');
    }

    // Show patterns
    if (analysis.relevantPatterns.length > 0) {
      console.log(chalk.yellow('🔄 Pattern alerts:\n'));
      analysis.relevantPatterns.forEach((p) => {
        console.log(`  ⚠️ ${p.description}`);
        if (p.suggestedIntervention) {
          console.log(chalk.dim(`     → ${p.suggestedIntervention}`));
        }
      });
      console.log('');
    }

    // Show suggestion
    console.log(chalk.cyan('🎯 Suggestion:\n'));
    console.log(`  ${analysis.defaultAction}`);
    console.log(chalk.dim(`  Confidence: ${analysis.confidence}%`));
    if (analysis.revisitTrigger) {
      console.log(chalk.dim(`  Revisit: ${analysis.revisitTrigger}`));
    }

    // Ask if they want to record a choice now
    const { recordNow } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'recordNow',
        message: 'Record your choice now?',
        default: false,
      },
    ]);

    if (recordNow) {
      const choiceAnswers = await inquirer.prompt([
        {
          type: 'input',
          name: 'choice',
          message: 'Your choice:',
        },
        {
          type: 'input',
          name: 'reasoning',
          message: 'Reasoning:',
        },
        {
          type: 'number',
          name: 'confidence',
          message: 'Confidence (0-100):',
          default: 70,
        },
      ]);

      recordChoice(decision.id, choiceAnswers.choice, choiceAnswers.reasoning, [], choiceAnswers.confidence);
      console.log(chalk.green('\n✅ Choice recorded!\n'));
    } else {
      console.log(chalk.dim(`\nDecision saved. ID: ${decision.id.slice(0, 8)}\n`));
    }
  });

// ============================================
// QUICK DECIDE
// ============================================

async function quickDecide(): Promise<void> {
  const { question } = await inquirer.prompt([
    {
      type: 'input',
      name: 'question',
      message: 'Quick question:',
    },
  ]);

  const result = compressDecision(question);

  console.log('\n');
  console.log(chalk.cyan('⚡ Quick Analysis:\n'));
  console.log(`  Reversible: ${result.isReversible ? chalk.green('Yes') : chalk.red('No')}`);
  console.log(`  High Impact: ${result.isHighImpact ? chalk.red('Yes') : chalk.green('No')}`);
  console.log(`\n  ${chalk.bold('Suggested Action:')} ${result.suggestedAction.toUpperCase()}`);
  console.log(chalk.dim(`  ${result.reasoning}`));
  console.log('');
}

// ============================================
// RECALL COMMAND
// ============================================

program
  .command('recall')
  .alias('r')
  .description('Search past decisions')
  .argument('[query]', 'Search query')
  .option('-d, --domain <domain>', 'Filter by domain')
  .option('-t, --tag <tag>', 'Filter by tag')
  .action(async (query, options) => {
    console.log(chalk.cyan('\n🔍 COMPASS - Recall\n'));

    let searchQuery = query;

    if (!searchQuery) {
      const answer = await inquirer.prompt([
        {
          type: 'input',
          name: 'query',
          message: 'What are you looking for?',
        },
      ]);
      searchQuery = answer.query;
    }

    const results = findSimilarDecisions(searchQuery, options.tag ? [options.tag] : [], options.domain);

    if (results.length === 0) {
      console.log(chalk.dim('No similar decisions found.\n'));
      return;
    }

    console.log(chalk.yellow(`Found ${results.length} related decisions:\n`));

    results.slice(0, 10).forEach((r, i) => {
      console.log(chalk.bold(`${i + 1}. ${r.decision.question}`));
      console.log(chalk.dim(`   ${r.timeSince} | ${r.decision.domain} | Score: ${r.relevanceScore.toFixed(0)}`));

      if (r.decision.choice) {
        console.log(chalk.green(`   → Choice: ${r.decision.choice}`));
      }
      if (r.decision.reasoning) {
        console.log(chalk.dim(`   → Reasoning: ${r.decision.reasoning}`));
      }
      if (r.decision.outcome) {
        console.log(chalk.blue(`   → Outcome: ${r.decision.outcome}`));
      }
      console.log('');
    });
  });

// ============================================
// REFLECT COMMAND
// ============================================

program
  .command('reflect')
  .description('View patterns and insights (Thinking Mirror)')
  .action(async () => {
    console.log(chalk.cyan('\n🪞 COMPASS - Thinking Mirror\n'));

    const reflections = generateReflection();
    const patterns = getAllPatterns();
    const stats = getStats();

    console.log(chalk.yellow('📊 Stats:\n'));
    console.log(`  Total decisions: ${stats.totalDecisions}`);
    console.log(`  Pending: ${stats.pendingDecisions}`);
    console.log(`  Beliefs recorded: ${stats.totalBeliefs}`);
    console.log(`  Patterns detected: ${stats.totalPatterns}`);
    console.log(`  Open loops: ${stats.openLoops}`);
    console.log('');

    console.log(chalk.yellow('🔮 Reflections:\n'));
    reflections.forEach((r) => {
      console.log(`  ${r}`);
    });
    console.log('');

    if (patterns.length > 0) {
      console.log(chalk.yellow('🔄 Detected Patterns:\n'));
      patterns.forEach((p) => {
        const typeEmoji = {
          delay: '⏳',
          overthink: '🔄',
          bias: '🎯',
          trigger: '⚡',
          success: '✅',
          failure: '❌',
        };
        console.log(`  ${typeEmoji[p.type] || '•'} [${p.type}] ${p.description}`);
        console.log(chalk.dim(`     Occurrences: ${p.occurrences}`));
        if (p.suggestedIntervention) {
          console.log(chalk.green(`     → ${p.suggestedIntervention}`));
        }
        console.log('');
      });
    }
  });

// ============================================
// BELIEF COMMAND
// ============================================

program
  .command('belief')
  .alias('b')
  .description('Manage beliefs and preferences')
  .option('-a, --add', 'Add a new belief')
  .option('-l, --list [category]', 'List beliefs')
  .action(async (options) => {
    console.log(chalk.cyan('\n💡 COMPASS - Beliefs\n'));

    if (options.add) {
      const answers = await inquirer.prompt([
        {
          type: 'list',
          name: 'category',
          message: 'Category:',
          choices: [
            { name: 'Value (what matters to me)', value: 'value' },
            { name: 'Preference (how I like things)', value: 'preference' },
            { name: 'Lesson (what I learned)', value: 'lesson' },
            { name: 'Constraint (my limits)', value: 'constraint' },
            { name: 'Health Rule', value: 'health-rule' },
            { name: 'Relationship Rule', value: 'relationship-rule' },
          ],
        },
        {
          type: 'input',
          name: 'statement',
          message: 'Statement:',
        },
        {
          type: 'input',
          name: 'context',
          message: 'Context (how did you learn this?):',
        },
        {
          type: 'input',
          name: 'tags',
          message: 'Tags (comma-separated):',
          default: '',
        },
      ]);

      const tags = answers.tags
        .split(',')
        .map((t: string) => t.trim())
        .filter((t: string) => t.length > 0);

      const belief = createBelief({
        category: answers.category as BeliefCategory,
        statement: answers.statement,
        context: answers.context,
        tags,
      });

      console.log(chalk.green(`\n✅ Belief recorded: ${belief.id.slice(0, 8)}\n`));
    } else {
      // List beliefs
      const category = typeof options.list === 'string' ? options.list : undefined;
      const beliefs = category ? getBeliefsByCategory(category as BeliefCategory) : getActiveBeliefs();

      if (beliefs.length === 0) {
        console.log(chalk.dim('No beliefs recorded yet. Use --add to create one.\n'));
        return;
      }

      console.log(chalk.yellow(`📚 ${beliefs.length} beliefs:\n`));

      const grouped = beliefs.reduce((acc, b) => {
        if (!acc[b.category]) acc[b.category] = [];
        acc[b.category].push(b);
        return acc;
      }, {} as Record<string, typeof beliefs>);

      Object.entries(grouped).forEach(([cat, list]) => {
        console.log(chalk.bold(`\n[${cat}]`));
        list.forEach((b) => {
          console.log(`  • ${b.statement}`);
          console.log(chalk.dim(`    (confidence: ${b.confidence}%, applied: ${b.timesApplied}x)`));
        });
      });
      console.log('');
    }
  });

// ============================================
// STATUS COMMAND
// ============================================

program
  .command('status')
  .alias('s')
  .description('View pending decisions and stats')
  .action(async () => {
    console.log(chalk.cyan('\n📋 COMPASS - Status\n'));

    const stats = getStats();
    const pending = getPendingDecisions();
    const warningPatterns = getWarningPatterns();

    // Stats
    console.log(chalk.yellow('📊 Overview:\n'));
    console.log(`  Decisions: ${stats.totalDecisions} total, ${stats.pendingDecisions} pending`);
    console.log(`  Beliefs: ${stats.totalBeliefs}`);
    console.log(`  Patterns: ${stats.totalPatterns}`);
    console.log(`  Open loops: ${stats.openLoops}`);
    console.log('');

    // Warning patterns
    if (warningPatterns.length > 0) {
      console.log(chalk.red('⚠️ Active Warnings:\n'));
      warningPatterns.forEach((p) => {
        console.log(`  • ${p.description}`);
      });
      console.log('');
    }

    // Pending decisions
    if (pending.length > 0) {
      console.log(chalk.yellow('⏳ Pending Decisions:\n'));
      pending.forEach((d) => {
        const daysOld = Math.floor(
          (Date.now() - new Date(d.createdAt).getTime()) / (1000 * 60 * 60 * 24)
        );
        const ageColor = daysOld > 7 ? chalk.red : daysOld > 3 ? chalk.yellow : chalk.dim;
        console.log(`  • ${d.question}`);
        console.log(ageColor(`    (${d.domain} | ${daysOld}d old | ${d.impact} impact)`));
      });
      console.log('');
    } else {
      console.log(chalk.green('✅ No pending decisions!\n'));
    }

    // Guardrails
    const guardrails = listGuardrails();
    const activeGuardrails = guardrails.filter((g) => g.enabled);
    console.log(chalk.dim(`🛡️ ${activeGuardrails.length}/${guardrails.length} guardrails active\n`));
  });

// ============================================
// HEALTH COMMAND
// ============================================

program
  .command('health')
  .description('Quick health advice and fix recording')
  .option('-r, --record', 'Record a health fix')
  .argument('[issue]', 'Health issue to look up')
  .action(async (issue, options) => {
    console.log(chalk.cyan('\n🏥 COMPASS - Health\n'));

    if (options.record) {
      const answers = await inquirer.prompt([
        {
          type: 'input',
          name: 'issue',
          message: 'Health issue:',
        },
        {
          type: 'input',
          name: 'fix',
          message: 'What worked:',
        },
      ]);

      recordHealthFix(answers.issue, answers.fix);
      console.log(chalk.green('\n✅ Health fix recorded!\n'));
    } else if (issue) {
      const advice = getQuickHealthAdvice(issue);
      console.log(chalk.yellow(`Advice for "${issue}":\n`));
      advice.forEach((a) => {
        console.log(`  • ${a}`);
      });
      console.log('');
    } else {
      const healthRules = getBeliefsByCategory('health-rule');
      if (healthRules.length === 0) {
        console.log(chalk.dim('No health fixes recorded yet. Use --record to add one.\n'));
      } else {
        console.log(chalk.yellow('📋 Recorded Health Fixes:\n'));
        healthRules.forEach((r) => {
          console.log(`  • ${r.statement}`);
        });
        console.log('');
      }
    }
  });

// ============================================
// CLOSE COMMAND
// ============================================

program
  .command('close')
  .description('Close a decision with outcome and retrospective')
  .argument('<id>', 'Decision ID (first 8 chars)')
  .action(async (id) => {
    const decisions = getAllDecisions();
    const decision = decisions.find((d) => d.id.startsWith(id));

    if (!decision) {
      console.log(chalk.red(`\nDecision not found: ${id}\n`));
      return;
    }

    console.log(chalk.cyan('\n📝 Close Decision\n'));
    console.log(`Question: ${decision.question}`);
    console.log(`Choice: ${decision.choice || 'Not recorded'}`);
    console.log('');

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'outcome',
        message: 'What was the outcome?',
      },
      {
        type: 'input',
        name: 'retrospective',
        message: 'Retrospective (what would you do differently?):',
      },
    ]);

    markExecuted(decision.id, answers.outcome);
    addRetrospective(decision.id, answers.retrospective);

    console.log(chalk.green('\n✅ Decision closed!\n'));
  });

// ============================================
// PARSE AND RUN
// ============================================

program.parse();
