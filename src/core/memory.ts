/**
 * COMPASS - Memory System
 *
 * Persistent memory for beliefs, preferences, and lessons learned
 */

import { v4 as uuid } from 'uuid';
import type { Belief, BeliefCategory, DecisionDomain, Decision } from '../types/index.js';
import * as store from '../storage/store.js';

// ============================================
// BELIEF CREATION
// ============================================

export function createBelief(params: {
  category: BeliefCategory;
  statement: string;
  context: string;
  evidence?: string[];
  sourceDecisionId?: string;
  tags?: string[];
  confidence?: number;
}): Belief {
  const now = new Date().toISOString();

  const belief: Belief = {
    id: uuid(),
    createdAt: now,
    updatedAt: now,
    category: params.category,
    statement: params.statement,
    context: params.context,
    sourceDecisionIds: params.sourceDecisionId ? [params.sourceDecisionId] : [],
    evidence: params.evidence || [],
    counterEvidence: [],
    confidence: params.confidence || 70,
    timesApplied: 0,
    active: true,
    tags: params.tags || [],
  };

  store.saveBelief(belief);
  return belief;
}

export function updateBelief(
  id: string,
  updates: Partial<Pick<Belief, 'statement' | 'confidence' | 'evidence' | 'counterEvidence' | 'active'>>
): Belief | null {
  const belief = store.getBelief(id);
  if (!belief) return null;

  Object.assign(belief, updates, { updatedAt: new Date().toISOString() });
  store.saveBelief(belief);
  return belief;
}

export function applyBelief(id: string): Belief | null {
  const belief = store.getBelief(id);
  if (!belief) return null;

  belief.timesApplied += 1;
  belief.lastApplied = new Date().toISOString();
  store.saveBelief(belief);
  return belief;
}

export function supersedeBelief(oldId: string, newBelief: Belief): void {
  const old = store.getBelief(oldId);
  if (old) {
    old.active = false;
    old.supersededBy = newBelief.id;
    old.updatedAt = new Date().toISOString();
    store.saveBelief(old);
  }
}

// ============================================
// BELIEF RETRIEVAL
// ============================================

export function findRelevantBeliefs(
  question: string,
  domain?: DecisionDomain,
  tags?: string[]
): Belief[] {
  const beliefs = store.getActiveBeliefs();
  const results: { belief: Belief; score: number }[] = [];

  const questionWords = tokenize(question);

  for (const belief of beliefs) {
    let score = 0;

    // Tag match
    if (tags && tags.length > 0) {
      const tagOverlap = tags.filter((t) => belief.tags.includes(t)).length;
      score += tagOverlap * 20;
    }

    // Statement similarity
    const beliefWords = tokenize(belief.statement);
    const overlap = questionWords.filter((w) => beliefWords.includes(w)).length;
    score += (overlap / Math.max(questionWords.length, 1)) * 50;

    // Context similarity
    const contextWords = tokenize(belief.context);
    const contextOverlap = questionWords.filter((w) => contextWords.includes(w)).length;
    score += (contextOverlap / Math.max(questionWords.length, 1)) * 30;

    // Confidence boost
    score += belief.confidence / 10;

    // Usage boost (beliefs that work get used more)
    score += Math.min(20, belief.timesApplied * 2);

    if (score > 10) {
      results.push({ belief, score });
    }
  }

  return results
    .sort((a, b) => b.score - a.score)
    .map((r) => r.belief);
}

export function getBeliefsByCategory(category: BeliefCategory): Belief[] {
  return store.getBeliefsByCategory(category);
}

export function getHealthRules(): Belief[] {
  return store.getBeliefsByCategory('health-rule');
}

export function getLessons(): Belief[] {
  return store.getBeliefsByCategory('lesson');
}

export function getPreferences(): Belief[] {
  return store.getBeliefsByCategory('preference');
}

export function getValues(): Belief[] {
  return store.getBeliefsByCategory('value');
}

// ============================================
// BELIEF EXTRACTION FROM DECISIONS
// ============================================

export function extractBeliefFromDecision(
  decision: Decision,
  statement: string,
  category: BeliefCategory
): Belief {
  return createBelief({
    category,
    statement,
    context: `Derived from decision: "${decision.question}"`,
    evidence: decision.reasoning ? [decision.reasoning] : [],
    sourceDecisionId: decision.id,
    tags: decision.tags,
    confidence: decision.confidenceLevel,
  });
}

export function suggestBeliefsFromDecision(decision: Decision): string[] {
  const suggestions: string[] = [];

  // If decision had a clear outcome, suggest a lesson
  if (decision.outcome && decision.status === 'closed') {
    if (decision.outcome.toLowerCase().includes('worked') ||
        decision.outcome.toLowerCase().includes('success') ||
        decision.outcome.toLowerCase().includes('good')) {
      suggestions.push(
        `When facing "${decision.domain}" decisions about ${extractTopic(decision.question)}, ${decision.choice} tends to work.`
      );
    }
  }

  // If there's a retrospective with regret
  if (decision.retrospective) {
    if (decision.retrospective.toLowerCase().includes('should have') ||
        decision.retrospective.toLowerCase().includes('regret') ||
        decision.retrospective.toLowerCase().includes('mistake')) {
      suggestions.push(
        `Lesson: ${decision.retrospective}`
      );
    }
  }

  return suggestions;
}

// ============================================
// BELIEF CONFLICT DETECTION
// ============================================

export function findConflictingBeliefs(newStatement: string): Belief[] {
  const beliefs = store.getActiveBeliefs();
  const conflicts: Belief[] = [];

  const negationWords = ['not', 'never', "don't", "doesn't", "shouldn't", 'avoid', 'stop'];
  const newWords = tokenize(newStatement);
  const newHasNegation = negationWords.some((n) => newStatement.toLowerCase().includes(n));

  for (const belief of beliefs) {
    const beliefWords = tokenize(belief.statement);
    const overlap = newWords.filter((w) => beliefWords.includes(w)).length;
    const similarity = overlap / Math.max(newWords.length, beliefWords.length);

    // High similarity but opposite polarity
    const beliefHasNegation = negationWords.some((n) =>
      belief.statement.toLowerCase().includes(n)
    );

    if (similarity > 0.5 && newHasNegation !== beliefHasNegation) {
      conflicts.push(belief);
    }
  }

  return conflicts;
}

// ============================================
// UTILITIES
// ============================================

function tokenize(text: string): string[] {
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
    'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
    'would', 'could', 'should', 'may', 'might', 'must', 'shall',
    'can', 'need', 'to', 'of', 'in', 'for', 'on', 'with', 'at',
    'by', 'from', 'as', 'into', 'through', 'during', 'before',
    'after', 'above', 'below', 'between', 'under', 'again',
    'i', 'me', 'my', 'we', 'our', 'you', 'your', 'he', 'him',
    'she', 'her', 'it', 'its', 'they', 'them', 'their',
  ]);

  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stopWords.has(word));
}

function extractTopic(question: string): string {
  // Extract main topic from question
  const words = tokenize(question);
  return words.slice(0, 3).join(' ') || 'this topic';
}
