/**
 * COMPASS - Health & Life Guardrails
 *
 * Simple rules auto-applied to prevent bad decisions under suboptimal conditions
 *
 * Examples:
 *   - If sleep < 6h → no major decisions allowed
 *   - If constipation/gas → surface previous effective fixes
 *   - If gym pain → block ego-driven decisions
 */

import { v4 as uuid } from 'uuid';
import type { Guardrail, GuardrailTrigger, Decision, Belief, ImpactLevel } from '../types/index.js';
import * as store from '../storage/store.js';
import { getHealthRules } from './memory.js';

// ============================================
// GUARDRAIL CHECKING
// ============================================

export interface GuardrailCheck {
  passed: boolean;
  blockedBy: Guardrail[];
  warnings: string[];
  suggestions: string[];
}

export function checkGuardrails(
  decision: Decision,
  currentState: {
    sleepHours?: number;
    hasHealthIssue?: boolean;
    healthIssueType?: string;
    emotionalState?: 'calm' | 'anxious' | 'angry' | 'excited' | 'sad';
    decisionsToday?: number;
  }
): GuardrailCheck {
  const guardrails = store.getActiveGuardrails();
  const blockedBy: Guardrail[] = [];
  const warnings: string[] = [];
  const suggestions: string[] = [];

  const isHighImpact = ['life-changing', 'significant'].includes(decision.impact);
  const isIrreversible = decision.reversibility === 'one-way-door';

  // Check sleep guardrail
  if (currentState.sleepHours !== undefined && currentState.sleepHours < 6) {
    const sleepGuard = guardrails.find((g) => g.trigger === 'sleep-deficit');
    if (sleepGuard && isHighImpact) {
      blockedBy.push(sleepGuard);
      warnings.push(`⚠️ Sleep deficit detected (${currentState.sleepHours}h). High-impact decisions blocked.`);
      suggestions.push('Sleep on it. Revisit tomorrow with a rested mind.');
      triggerGuardrail(sleepGuard.id);
    }
  }

  // Check health guardrail
  if (currentState.hasHealthIssue) {
    const healthGuard = guardrails.find((g) => g.trigger === 'health-issue');
    if (healthGuard) {
      // Get previous health fixes from memory
      const healthRules = getHealthRules();
      const relevantFixes = healthRules.filter((r) =>
        currentState.healthIssueType
          ? r.statement.toLowerCase().includes(currentState.healthIssueType.toLowerCase())
          : true
      );

      if (relevantFixes.length > 0) {
        suggestions.push('Previous effective fixes for this health issue:');
        relevantFixes.forEach((fix) => {
          suggestions.push(`  → ${fix.statement}`);
        });
      }

      if (isHighImpact || isIrreversible) {
        blockedBy.push(healthGuard);
        warnings.push('⚠️ Health issue active. Major decisions blocked.');
        triggerGuardrail(healthGuard.id);
      }
    }
  }

  // Check emotional state guardrail
  if (currentState.emotionalState && currentState.emotionalState !== 'calm') {
    const emotionalGuard = guardrails.find((g) => g.trigger === 'emotional-state');
    if (emotionalGuard) {
      const highEmotionDomains = ['relationships', 'career', 'social'];
      const isEmotionalDomain = highEmotionDomains.includes(decision.domain);

      if (isEmotionalDomain && (isHighImpact || isIrreversible)) {
        blockedBy.push(emotionalGuard);
        warnings.push(
          `⚠️ Elevated emotional state (${currentState.emotionalState}). 24h cooling period recommended.`
        );
        suggestions.push('Write down your thoughts. Revisit when calm.');
        triggerGuardrail(emotionalGuard.id);
      } else {
        warnings.push(
          `💡 Note: You're in a ${currentState.emotionalState} state. Factor this into your decision.`
        );
      }
    }
  }

  // Check decision fatigue
  if (currentState.decisionsToday !== undefined && currentState.decisionsToday >= 5) {
    const fatigueGuard = guardrails.find((g) => g.trigger === 'decision-fatigue');
    if (fatigueGuard && !isHighImpact) {
      warnings.push(`⚠️ Decision fatigue (${currentState.decisionsToday} decisions today).`);
      suggestions.push('Consider deferring non-urgent decisions to tomorrow.');
      triggerGuardrail(fatigueGuard.id);
    }
  }

  return {
    passed: blockedBy.length === 0,
    blockedBy,
    warnings,
    suggestions,
  };
}

function triggerGuardrail(id: string): void {
  const guardrails = store.getGuardrails();
  const guardrail = guardrails.find((g) => g.id === id);
  if (guardrail) {
    store.updateGuardrail(id, {
      timesTriggered: guardrail.timesTriggered + 1,
      lastTriggered: new Date().toISOString(),
    });
  }
}

// ============================================
// GUARDRAIL MANAGEMENT
// ============================================

export function createGuardrail(params: {
  trigger: GuardrailTrigger;
  condition: string;
  action: string;
}): Guardrail {
  const guardrail: Guardrail = {
    id: uuid(),
    createdAt: new Date().toISOString(),
    trigger: params.trigger,
    condition: params.condition,
    action: params.action,
    enabled: true,
    timesTriggered: 0,
  };

  const data = store.loadData();
  data.guardrails.push(guardrail);
  store.saveData(data);

  return guardrail;
}

export function toggleGuardrail(id: string, enabled: boolean): void {
  store.updateGuardrail(id, { enabled });
}

export function listGuardrails(): Guardrail[] {
  return store.getGuardrails();
}

export function getGuardrailStats(): {
  total: number;
  enabled: number;
  mostTriggered: Guardrail | null;
} {
  const guardrails = store.getGuardrails();
  const enabled = guardrails.filter((g) => g.enabled);
  const sorted = [...guardrails].sort((a, b) => b.timesTriggered - a.timesTriggered);

  return {
    total: guardrails.length,
    enabled: enabled.length,
    mostTriggered: sorted[0] || null,
  };
}

// ============================================
// QUICK HEALTH CHECKS
// ============================================

export function recordHealthFix(issue: string, fix: string): Belief {
  const { createBelief } = require('./memory.js');
  return createBelief({
    category: 'health-rule',
    statement: `For ${issue}: ${fix}`,
    context: `Recorded as effective fix for ${issue}`,
    confidence: 80,
    tags: ['health', issue.toLowerCase()],
  });
}

export function getQuickHealthAdvice(issue: string): string[] {
  const healthRules = getHealthRules();
  const relevant = healthRules.filter((r) =>
    r.statement.toLowerCase().includes(issue.toLowerCase())
  );

  if (relevant.length === 0) {
    return [`No previous fixes recorded for "${issue}". Record what works!`];
  }

  return relevant.map((r) => r.statement);
}

// ============================================
// DECISION IMPACT ANALYSIS
// ============================================

export function shouldBlock(
  impact: ImpactLevel,
  reversibility: string,
  guardrailCheck: GuardrailCheck
): {
  block: boolean;
  reason: string;
} {
  if (guardrailCheck.blockedBy.length === 0) {
    return { block: false, reason: 'All guardrails passed.' };
  }

  // Always block one-way-door + high-impact
  if (reversibility === 'one-way-door' && ['life-changing', 'significant'].includes(impact)) {
    return {
      block: true,
      reason: `Blocked: Irreversible high-impact decision while ${guardrailCheck.blockedBy.map((g) => g.trigger).join(', ')} active.`,
    };
  }

  // Warn but don't block for two-way-door
  if (reversibility === 'two-way-door') {
    return {
      block: false,
      reason: `Warning: ${guardrailCheck.warnings.join(' ')} But decision is reversible, so proceed with caution.`,
    };
  }

  return { block: false, reason: 'Low-risk decision. Guardrails noted but not blocking.' };
}
