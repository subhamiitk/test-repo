/**
 * COMPASS - Decision Engine
 *
 * Core logic for analyzing decisions and generating recommendations
 */

import { v4 as uuid } from 'uuid';
import type {
  Decision,
  DecisionDomain,
  ReversibilityLevel,
  ImpactLevel,
  DecisionSuggestion,
  RecallResult,
} from '../types/index.js';
import * as store from '../storage/store.js';
import { findRelevantBeliefs } from './memory.js';
import { detectPatterns, getRelevantPatterns } from './patterns.js';

// ============================================
// DECISION CREATION
// ============================================

export function createDecision(params: {
  question: string;
  context: string;
  domain: DecisionDomain;
  reversibility: ReversibilityLevel;
  impact: ImpactLevel;
  timeHorizon: string;
  tags?: string[];
  emotionalState?: string;
}): Decision {
  const now = new Date().toISOString();

  const decision: Decision = {
    id: uuid(),
    createdAt: now,
    updatedAt: now,
    question: params.question,
    context: params.context,
    reversibility: params.reversibility,
    impact: params.impact,
    domain: params.domain,
    timeHorizon: params.timeHorizon,
    choice: null,
    reasoning: null,
    alternatives: [],
    status: 'pending',
    tags: params.tags || [],
    relatedDecisionIds: [],
    relatedBeliefIds: [],
    confidenceLevel: 0,
    emotionalState: params.emotionalState,
  };

  // Auto-link related decisions
  const similar = findSimilarDecisions(decision.question, decision.tags, decision.domain);
  decision.relatedDecisionIds = similar.slice(0, 5).map((r) => r.decision.id);

  // Auto-link relevant beliefs
  const beliefs = findRelevantBeliefs(decision.question, decision.domain, decision.tags);
  decision.relatedBeliefIds = beliefs.map((b) => b.id);

  store.saveDecision(decision);
  return decision;
}

export function recordChoice(
  decisionId: string,
  choice: string,
  reasoning: string,
  alternatives: string[] = [],
  confidence: number = 70
): Decision | null {
  const decision = store.getDecision(decisionId);
  if (!decision) return null;

  decision.choice = choice;
  decision.reasoning = reasoning;
  decision.alternatives = alternatives;
  decision.confidenceLevel = confidence;
  decision.status = 'decided';
  decision.updatedAt = new Date().toISOString();

  store.saveDecision(decision);

  // Detect new patterns based on this decision
  detectPatterns(decision);

  return decision;
}

export function markExecuted(decisionId: string, outcome?: string): Decision | null {
  const decision = store.getDecision(decisionId);
  if (!decision) return null;

  decision.status = 'executed';
  decision.outcome = outcome;
  decision.updatedAt = new Date().toISOString();

  store.saveDecision(decision);
  return decision;
}

export function addRetrospective(decisionId: string, retrospective: string): Decision | null {
  const decision = store.getDecision(decisionId);
  if (!decision) return null;

  decision.retrospective = retrospective;
  decision.status = 'closed';
  decision.updatedAt = new Date().toISOString();

  store.saveDecision(decision);
  return decision;
}

// ============================================
// DECISION ANALYSIS
// ============================================

export function analyzeDecision(question: string, context: string): DecisionSuggestion {
  const allDecisions = store.getAllDecisions();

  // Find similar past decisions
  const similar = findSimilarDecisions(question, [], undefined, context);

  // Get relevant beliefs
  const beliefs = findRelevantBeliefs(question, undefined, []);

  // Get relevant patterns
  const patterns = getRelevantPatterns(question);

  // Get active guardrails
  const guardrails = store.getActiveGuardrails();

  // Generate default action suggestion
  const suggestion = generateSuggestion(question, similar, beliefs, patterns, guardrails);

  return {
    defaultAction: suggestion.action,
    confidence: suggestion.confidence,
    reasoning: suggestion.reasoning,
    revisitTrigger: suggestion.revisitTrigger,
    relatedDecisions: similar.slice(0, 5),
    applicableBeliefs: beliefs.slice(0, 5),
    relevantPatterns: patterns.slice(0, 3),
    activeGuardrails: guardrails,
  };
}

// ============================================
// SIMILARITY & RECALL
// ============================================

export function findSimilarDecisions(
  question: string,
  tags: string[],
  domain?: DecisionDomain,
  context?: string
): RecallResult[] {
  const decisions = store.getAllDecisions();
  const results: RecallResult[] = [];

  const questionWords = tokenize(question);
  const contextWords = context ? tokenize(context) : [];

  for (const decision of decisions) {
    let score = 0;
    const reasons: string[] = [];

    // Domain match
    if (domain && decision.domain === domain) {
      score += 20;
      reasons.push('same domain');
    }

    // Tag overlap
    const tagOverlap = tags.filter((t) => decision.tags.includes(t)).length;
    if (tagOverlap > 0) {
      score += tagOverlap * 15;
      reasons.push(`${tagOverlap} matching tags`);
    }

    // Question similarity (keyword overlap)
    const decisionWords = tokenize(decision.question);
    const questionOverlap = questionWords.filter((w) => decisionWords.includes(w)).length;
    const questionSimilarity = questionOverlap / Math.max(questionWords.length, 1);
    if (questionSimilarity > 0.2) {
      score += questionSimilarity * 40;
      reasons.push('similar question');
    }

    // Context similarity
    if (context && decision.context) {
      const decisionContextWords = tokenize(decision.context);
      const contextOverlap = contextWords.filter((w) => decisionContextWords.includes(w)).length;
      const contextSimilarity = contextOverlap / Math.max(contextWords.length, 1);
      if (contextSimilarity > 0.15) {
        score += contextSimilarity * 25;
        reasons.push('similar context');
      }
    }

    // Recency bonus (decisions from last 90 days get a small boost)
    const daysSince = daysBetween(new Date(decision.createdAt), new Date());
    if (daysSince < 90) {
      score += Math.max(0, 10 - daysSince / 9);
    }

    if (score > 15) {
      results.push({
        decision,
        relevanceScore: Math.min(100, score),
        matchReason: reasons.join(', ') || 'general similarity',
        timeSince: formatTimeSince(new Date(decision.createdAt)),
      });
    }
  }

  return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
}

// ============================================
// SUGGESTION GENERATION
// ============================================

function generateSuggestion(
  question: string,
  similar: RecallResult[],
  beliefs: ReturnType<typeof findRelevantBeliefs>,
  patterns: ReturnType<typeof getRelevantPatterns>,
  guardrails: ReturnType<typeof store.getActiveGuardrails>
): { action: string; confidence: number; reasoning: string; revisitTrigger?: string } {
  const parts: string[] = [];
  let confidence = 50;
  let action = 'Needs more analysis';
  let revisitTrigger: string | undefined;

  // Check guardrails first
  const relevantGuardrails = guardrails.filter((g) => g.enabled);
  if (relevantGuardrails.length > 0) {
    parts.push(`Active guardrails: ${relevantGuardrails.map((g) => g.action).join('; ')}`);
  }

  // Use past decisions
  if (similar.length > 0) {
    const topMatch = similar[0];
    if (topMatch.decision.choice && topMatch.relevanceScore > 50) {
      action = `Consider: "${topMatch.decision.choice}" (worked ${topMatch.timeSince} ago)`;
      confidence = Math.min(85, 50 + topMatch.relevanceScore / 3);
      parts.push(
        `You faced a similar decision ${topMatch.timeSince} ago: "${topMatch.decision.question}"`
      );
      if (topMatch.decision.reasoning) {
        parts.push(`Your reasoning then: ${topMatch.decision.reasoning}`);
      }
      if (topMatch.decision.outcome) {
        parts.push(`Outcome: ${topMatch.decision.outcome}`);
      }
    }
  }

  // Apply beliefs
  if (beliefs.length > 0) {
    parts.push('Relevant beliefs:');
    beliefs.slice(0, 3).forEach((b) => {
      parts.push(`  - ${b.statement}`);
    });
    confidence = Math.min(95, confidence + beliefs.length * 5);
  }

  // Apply patterns
  const warningPatterns = patterns.filter((p) => p.type === 'delay' || p.type === 'overthink');
  if (warningPatterns.length > 0) {
    parts.push('Pattern alert:');
    warningPatterns.forEach((p) => {
      parts.push(`  ⚠️ ${p.description}`);
      if (p.suggestedIntervention) {
        action = p.suggestedIntervention;
      }
    });
  }

  // Set revisit trigger
  if (confidence < 70) {
    revisitTrigger = 'After 48 hours or new information';
  }

  return {
    action,
    confidence,
    reasoning: parts.join('\n') || 'No prior context available. This appears to be a new type of decision.',
    revisitTrigger,
  };
}

// ============================================
// DECISION COMPRESSION
// ============================================

export function compressDecision(question: string): {
  isReversible: boolean;
  isHighImpact: boolean;
  suggestedAction: 'act-now' | 'wait-48h' | 'gather-info' | 'delegate' | 'ignore';
  reasoning: string;
} {
  const analysis = analyzeDecision(question, '');
  const similar = analysis.relatedDecisions;

  // Simple heuristics for decision compression
  const keywords = question.toLowerCase();

  // Reversibility signals
  const irreversibleSignals = ['marry', 'quit', 'move', 'buy house', 'surgery', 'lawsuit'];
  const reversibleSignals = ['try', 'test', 'experiment', 'reply', 'message', 'gym', 'food'];

  const isReversible =
    reversibleSignals.some((s) => keywords.includes(s)) &&
    !irreversibleSignals.some((s) => keywords.includes(s));

  // Impact signals
  const highImpactSignals = ['career', 'relationship', 'health', 'money', 'move', 'job'];
  const lowImpactSignals = ['reply', 'text', 'food', 'watch', 'buy small'];

  const isHighImpact =
    highImpactSignals.some((s) => keywords.includes(s)) &&
    !lowImpactSignals.some((s) => keywords.includes(s));

  // Decision matrix
  let suggestedAction: 'act-now' | 'wait-48h' | 'gather-info' | 'delegate' | 'ignore';
  let reasoning: string;

  if (!isHighImpact && isReversible) {
    suggestedAction = 'act-now';
    reasoning = 'Low impact, easily reversible. Just do it.';
  } else if (!isHighImpact && !isReversible) {
    suggestedAction = 'wait-48h';
    reasoning = 'Low impact but hard to reverse. Wait 48h to be sure.';
  } else if (isHighImpact && isReversible) {
    suggestedAction = 'gather-info';
    reasoning = 'High impact but reversible. Get more information, then act.';
  } else {
    suggestedAction = 'wait-48h';
    reasoning = 'High impact and hard to reverse. Sleep on it. No rush.';
  }

  // Override with past decisions if strong match
  if (similar.length > 0 && similar[0].relevanceScore > 70) {
    reasoning += ` (Note: You faced this before - ${similar[0].timeSince} ago)`;
  }

  return { isReversible, isHighImpact, suggestedAction, reasoning };
}

// ============================================
// UTILITIES
// ============================================

function tokenize(text: string): string[] {
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
    'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
    'would', 'could', 'should', 'may', 'might', 'must', 'shall',
    'can', 'need', 'dare', 'ought', 'used', 'to', 'of', 'in',
    'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into',
    'through', 'during', 'before', 'after', 'above', 'below',
    'between', 'under', 'again', 'further', 'then', 'once',
    'here', 'there', 'when', 'where', 'why', 'how', 'all',
    'each', 'few', 'more', 'most', 'other', 'some', 'such',
    'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
    'too', 'very', 'just', 'and', 'but', 'if', 'or', 'because',
    'until', 'while', 'although', 'though', 'i', 'me', 'my',
    'myself', 'we', 'our', 'you', 'your', 'he', 'him', 'his',
    'she', 'her', 'it', 'its', 'they', 'them', 'their', 'what',
    'which', 'who', 'whom', 'this', 'that', 'these', 'those',
  ]);

  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stopWords.has(word));
}

function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round(Math.abs((date2.getTime() - date1.getTime()) / oneDay));
}

function formatTimeSince(date: Date): string {
  const days = daysBetween(date, new Date());

  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}
