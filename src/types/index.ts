/**
 * COMPASS - Personal Decision OS
 * Core Type Definitions
 *
 * Philosophy: Reduce thinking cost without reducing intelligence
 */

// ============================================
// DECISION TYPES
// ============================================

export type ReversibilityLevel = 'one-way-door' | 'two-way-door' | 'easily-reversible';
export type ImpactLevel = 'life-changing' | 'significant' | 'moderate' | 'minor' | 'trivial';
export type DecisionDomain =
  | 'career'
  | 'health'
  | 'relationships'
  | 'finance'
  | 'learning'
  | 'creative'
  | 'daily'
  | 'social'
  | 'travel'
  | 'research';

export type DecisionStatus = 'pending' | 'decided' | 'executed' | 'revisit' | 'closed';

export interface Decision {
  id: string;
  createdAt: string;
  updatedAt: string;

  // The core question
  question: string;
  context: string;

  // Analysis
  reversibility: ReversibilityLevel;
  impact: ImpactLevel;
  domain: DecisionDomain;
  timeHorizon: string; // "immediate", "this week", "this month", "this year", "multi-year"

  // Decision made
  choice: string | null;
  reasoning: string | null;
  alternatives: string[];

  // Outcome tracking
  status: DecisionStatus;
  outcome?: string;
  retrospective?: string;

  // Connections
  tags: string[];
  relatedDecisionIds: string[];
  relatedBeliefIds: string[];

  // Meta
  confidenceLevel: number; // 0-100
  revisitDate?: string;
  emotionalState?: string;
}

// ============================================
// BELIEF / PREFERENCE TYPES
// ============================================

export type BeliefCategory =
  | 'value'           // Core values (what matters)
  | 'preference'      // How you like things done
  | 'lesson'          // Things learned from experience
  | 'constraint'      // Personal limits/boundaries
  | 'pattern'         // Recurring behavior (detected)
  | 'health-rule'     // Health-specific rules
  | 'relationship-rule'; // Social/relationship rules

export interface Belief {
  id: string;
  createdAt: string;
  updatedAt: string;

  category: BeliefCategory;
  statement: string;
  context: string;

  // Evidence
  sourceDecisionIds: string[];
  evidence: string[];
  counterEvidence: string[];

  // Strength
  confidence: number; // 0-100
  timesApplied: number;
  lastApplied?: string;

  // Status
  active: boolean;
  supersededBy?: string; // ID of belief that replaced this

  tags: string[];
}

// ============================================
// PATTERN TYPES (Thinking Mirror)
// ============================================

export type PatternType =
  | 'delay'           // "You tend to delay X"
  | 'overthink'       // "You're seeking certainty again"
  | 'bias'            // "You overvalue rare outcomes"
  | 'trigger'         // "When X happens, you tend to Y"
  | 'success'         // "This approach worked for you"
  | 'failure';        // "This approach didn't work"

export interface Pattern {
  id: string;
  createdAt: string;
  updatedAt: string;

  type: PatternType;
  description: string;

  // Evidence
  sourceDecisionIds: string[];
  occurrences: number;
  lastOccurred?: string;

  // Response
  suggestedIntervention?: string;

  active: boolean;
  tags: string[];
}

// ============================================
// GUARDRAIL TYPES
// ============================================

export type GuardrailTrigger =
  | 'sleep-deficit'
  | 'health-issue'
  | 'emotional-state'
  | 'time-pressure'
  | 'decision-fatigue';

export interface Guardrail {
  id: string;
  createdAt: string;

  trigger: GuardrailTrigger;
  condition: string;
  action: string;

  // When active
  activeUntil?: string;

  // History
  timesTriggered: number;
  lastTriggered?: string;

  enabled: boolean;
}

// ============================================
// OPEN LOOP TYPES
// ============================================

export type LoopStatus = 'active' | 'waiting' | 'blocked' | 'resolved';

export interface OpenLoop {
  id: string;
  createdAt: string;
  updatedAt: string;

  title: string;
  description: string;
  domain: DecisionDomain;

  status: LoopStatus;
  nextAction?: string;
  blockedBy?: string;

  relatedDecisionIds: string[];

  // Review
  lastReviewed?: string;
  reviewIntervalDays: number;
}

// ============================================
// RECALL TYPES
// ============================================

export interface RecallResult {
  decision: Decision;
  relevanceScore: number;
  matchReason: string;
  timeSince: string;
}

export interface DecisionSuggestion {
  defaultAction: string;
  confidence: number;
  reasoning: string;
  revisitTrigger?: string;
  relatedDecisions: RecallResult[];
  applicableBeliefs: Belief[];
  relevantPatterns: Pattern[];
  activeGuardrails: Guardrail[];
}

// ============================================
// STORAGE TYPES
// ============================================

export interface CompassData {
  version: string;
  lastUpdated: string;
  decisions: Decision[];
  beliefs: Belief[];
  patterns: Pattern[];
  guardrails: Guardrail[];
  openLoops: OpenLoop[];
}
