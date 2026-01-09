/**
 * COMPASS - Pattern Detection (Thinking Mirror)
 *
 * Detects recurring patterns in decision-making behavior
 * Surfaces insights like:
 *   - "You're seeking certainty again"
 *   - "You tend to delay relationship decisions"
 *   - "This is similar to X situation you regretted delaying"
 */

import { v4 as uuid } from 'uuid';
import type { Pattern, PatternType, Decision } from '../types/index.js';
import * as store from '../storage/store.js';

// ============================================
// PATTERN DETECTION
// ============================================

export function detectPatterns(newDecision: Decision): Pattern[] {
  const detectedPatterns: Pattern[] = [];
  const allDecisions = store.getAllDecisions();
  const existingPatterns = store.getAllPatterns();

  // 1. Detect delay patterns
  const delayPattern = detectDelayPattern(newDecision, allDecisions);
  if (delayPattern) detectedPatterns.push(delayPattern);

  // 2. Detect overthinking patterns
  const overthinkPattern = detectOverthinkPattern(newDecision, allDecisions);
  if (overthinkPattern) detectedPatterns.push(overthinkPattern);

  // 3. Detect recurring topic patterns
  const recurringPattern = detectRecurringPattern(newDecision, allDecisions);
  if (recurringPattern) detectedPatterns.push(recurringPattern);

  // 4. Detect bias patterns
  const biasPattern = detectBiasPattern(newDecision, allDecisions);
  if (biasPattern) detectedPatterns.push(biasPattern);

  // Update or save patterns
  for (const pattern of detectedPatterns) {
    const existing = existingPatterns.find(
      (p) => p.description === pattern.description && p.type === pattern.type
    );

    if (existing) {
      existing.occurrences += 1;
      existing.lastOccurred = new Date().toISOString();
      existing.sourceDecisionIds.push(newDecision.id);
      store.savePattern(existing);
    } else {
      store.savePattern(pattern);
    }
  }

  return detectedPatterns;
}

// ============================================
// SPECIFIC PATTERN DETECTORS
// ============================================

function detectDelayPattern(
  newDecision: Decision,
  allDecisions: Decision[]
): Pattern | null {
  // Look for decisions in the same domain that stayed pending too long
  const domainDecisions = allDecisions.filter(
    (d) => d.domain === newDecision.domain && d.status === 'pending'
  );

  // If there are multiple pending decisions in same domain
  if (domainDecisions.length >= 2) {
    const oldestPending = domainDecisions.reduce((oldest, d) =>
      new Date(d.createdAt) < new Date(oldest.createdAt) ? d : oldest
    );

    const daysPending = daysBetween(new Date(oldestPending.createdAt), new Date());

    if (daysPending > 7) {
      return createPattern({
        type: 'delay',
        description: `You tend to delay ${newDecision.domain} decisions. "${oldestPending.question}" has been pending for ${daysPending} days.`,
        sourceDecisionId: newDecision.id,
        suggestedIntervention: `Consider: Set a deadline or make a reversible choice now for "${oldestPending.question}"`,
      });
    }
  }

  return null;
}

function detectOverthinkPattern(
  newDecision: Decision,
  allDecisions: Decision[]
): Pattern | null {
  // Look for decisions with many alternatives listed (sign of overthinking)
  const recentDecisions = allDecisions.filter((d) => {
    const days = daysBetween(new Date(d.createdAt), new Date());
    return days < 30;
  });

  const decisionsWithManyAlternatives = recentDecisions.filter(
    (d) => d.alternatives.length >= 3
  );

  if (decisionsWithManyAlternatives.length >= 3) {
    return createPattern({
      type: 'overthink',
      description: "You're exploring many alternatives before deciding. This might be seeking certainty.",
      sourceDecisionId: newDecision.id,
      suggestedIntervention: 'Try: Pick the "good enough" option. Perfect clarity rarely comes before action.',
    });
  }

  // Look for similar questions asked repeatedly
  const similarQuestions = allDecisions.filter((d) => {
    const similarity = calculateSimilarity(d.question, newDecision.question);
    return similarity > 0.6 && d.id !== newDecision.id;
  });

  if (similarQuestions.length >= 2) {
    return createPattern({
      type: 'overthink',
      description: `You've asked variations of "${truncate(newDecision.question, 50)}" ${similarQuestions.length + 1} times.`,
      sourceDecisionId: newDecision.id,
      suggestedIntervention: 'Consider: Make a commitment and stop revisiting. The cost of deciding is less than the cost of uncertainty.',
    });
  }

  return null;
}

function detectRecurringPattern(
  newDecision: Decision,
  allDecisions: Decision[]
): Pattern | null {
  // Find decisions with similar tags that had outcomes
  const relatedWithOutcomes = allDecisions.filter((d) => {
    if (!d.outcome || d.id === newDecision.id) return false;
    const tagOverlap = newDecision.tags.filter((t) => d.tags.includes(t)).length;
    return tagOverlap > 0;
  });

  // Check for regret patterns
  const regretted = relatedWithOutcomes.filter(
    (d) =>
      d.retrospective?.toLowerCase().includes('regret') ||
      d.retrospective?.toLowerCase().includes('should have') ||
      d.retrospective?.toLowerCase().includes('mistake')
  );

  if (regretted.length > 0) {
    const mostRecent = regretted[regretted.length - 1];
    return createPattern({
      type: 'failure',
      description: `Similar to "${truncate(mostRecent.question, 40)}" which you regretted.`,
      sourceDecisionId: newDecision.id,
      suggestedIntervention: `Learn from last time: ${mostRecent.retrospective}`,
    });
  }

  // Check for success patterns
  const successful = relatedWithOutcomes.filter(
    (d) =>
      d.outcome?.toLowerCase().includes('worked') ||
      d.outcome?.toLowerCase().includes('success') ||
      d.outcome?.toLowerCase().includes('good')
  );

  if (successful.length > 0) {
    const mostRecent = successful[successful.length - 1];
    return createPattern({
      type: 'success',
      description: `Similar to "${truncate(mostRecent.question, 40)}" which worked well.`,
      sourceDecisionId: newDecision.id,
      suggestedIntervention: `What worked: ${mostRecent.choice}`,
    });
  }

  return null;
}

function detectBiasPattern(
  newDecision: Decision,
  allDecisions: Decision[]
): Pattern | null {
  // Detect if user consistently overestimates or underestimates confidence
  const closedDecisions = allDecisions.filter(
    (d) => d.status === 'closed' && d.outcome && d.confidenceLevel > 0
  );

  if (closedDecisions.length < 5) return null;

  // Check for overconfidence (high confidence + bad outcomes)
  const overconfident = closedDecisions.filter((d) => {
    const badOutcome =
      d.outcome?.toLowerCase().includes('wrong') ||
      d.outcome?.toLowerCase().includes('fail') ||
      d.outcome?.toLowerCase().includes('mistake');
    return d.confidenceLevel > 80 && badOutcome;
  });

  if (overconfident.length >= 2) {
    return createPattern({
      type: 'bias',
      description: 'You tend to be overconfident. High-confidence decisions have sometimes gone wrong.',
      sourceDecisionId: newDecision.id,
      suggestedIntervention: 'Try: Lower your confidence by 20%. What could go wrong?',
    });
  }

  // Check for underconfidence (low confidence + good outcomes)
  const underconfident = closedDecisions.filter((d) => {
    const goodOutcome =
      d.outcome?.toLowerCase().includes('worked') ||
      d.outcome?.toLowerCase().includes('success') ||
      d.outcome?.toLowerCase().includes('good');
    return d.confidenceLevel < 50 && goodOutcome;
  });

  if (underconfident.length >= 2) {
    return createPattern({
      type: 'bias',
      description: 'You tend to underestimate yourself. Low-confidence decisions often work out.',
      sourceDecisionId: newDecision.id,
      suggestedIntervention: 'Trust your instincts more. You know more than you think.',
    });
  }

  return null;
}

// ============================================
// PATTERN RETRIEVAL
// ============================================

export function getRelevantPatterns(question: string): Pattern[] {
  const patterns = store.getActivePatterns();
  const results: { pattern: Pattern; score: number }[] = [];

  const questionWords = tokenize(question);

  for (const pattern of patterns) {
    let score = 0;

    // Description similarity
    const patternWords = tokenize(pattern.description);
    const overlap = questionWords.filter((w) => patternWords.includes(w)).length;
    score += (overlap / Math.max(questionWords.length, 1)) * 50;

    // Recency (recent patterns more relevant)
    if (pattern.lastOccurred) {
      const days = daysBetween(new Date(pattern.lastOccurred), new Date());
      if (days < 30) score += 20;
      else if (days < 90) score += 10;
    }

    // Frequency (more occurrences = more established pattern)
    score += Math.min(30, pattern.occurrences * 5);

    if (score > 10) {
      results.push({ pattern, score });
    }
  }

  return results.sort((a, b) => b.score - a.score).map((r) => r.pattern);
}

export function getAllPatterns(): Pattern[] {
  return store.getAllPatterns();
}

export function getPatternsByType(type: PatternType): Pattern[] {
  return store.getAllPatterns().filter((p) => p.type === type);
}

export function getWarningPatterns(): Pattern[] {
  return store.getActivePatterns().filter(
    (p) => p.type === 'delay' || p.type === 'overthink' || p.type === 'bias'
  );
}

// ============================================
// REFLECTION
// ============================================

export function generateReflection(): string[] {
  const patterns = store.getActivePatterns();
  const decisions = store.getAllDecisions();
  const reflections: string[] = [];

  // Delay patterns
  const delayPatterns = patterns.filter((p) => p.type === 'delay');
  if (delayPatterns.length > 0) {
    reflections.push(
      `📌 You have ${delayPatterns.length} delay patterns detected. Consider setting deadlines.`
    );
  }

  // Pending decisions
  const pending = decisions.filter((d) => d.status === 'pending');
  if (pending.length > 3) {
    reflections.push(
      `⚠️ You have ${pending.length} pending decisions. Decision debt accumulates mental load.`
    );
  }

  // Overthinking
  const overthinkPatterns = patterns.filter((p) => p.type === 'overthink');
  if (overthinkPatterns.length > 0) {
    reflections.push(
      `🔄 Overthinking pattern detected. Remember: clarity comes from action, not more thinking.`
    );
  }

  // Success patterns
  const successPatterns = patterns.filter((p) => p.type === 'success');
  if (successPatterns.length > 0) {
    reflections.push(
      `✅ You have ${successPatterns.length} successful approaches recorded. Build on what works.`
    );
  }

  // Bias patterns
  const biasPatterns = patterns.filter((p) => p.type === 'bias');
  for (const bias of biasPatterns) {
    reflections.push(`🎯 ${bias.description}`);
  }

  if (reflections.length === 0) {
    reflections.push(
      '🧘 No concerning patterns detected. Keep making decisions and building data.'
    );
  }

  return reflections;
}

// ============================================
// UTILITIES
// ============================================

function createPattern(params: {
  type: PatternType;
  description: string;
  sourceDecisionId: string;
  suggestedIntervention?: string;
}): Pattern {
  return {
    id: uuid(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    type: params.type,
    description: params.description,
    sourceDecisionIds: [params.sourceDecisionId],
    occurrences: 1,
    lastOccurred: new Date().toISOString(),
    suggestedIntervention: params.suggestedIntervention,
    active: true,
    tags: [],
  };
}

function tokenize(text: string): string[] {
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'to', 'of',
    'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through',
    'i', 'me', 'my', 'we', 'our', 'you', 'your', 'he', 'him', 'she', 'her',
    'it', 'its', 'they', 'them', 'their', 'this', 'that', 'these', 'those',
  ]);

  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stopWords.has(word));
}

function calculateSimilarity(text1: string, text2: string): number {
  const words1 = tokenize(text1);
  const words2 = tokenize(text2);

  if (words1.length === 0 || words2.length === 0) return 0;

  const overlap = words1.filter((w) => words2.includes(w)).length;
  return overlap / Math.max(words1.length, words2.length);
}

function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round(Math.abs((date2.getTime() - date1.getTime()) / oneDay));
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}
