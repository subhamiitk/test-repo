/**
 * COMPASS - Local-First Storage
 *
 * Simple JSON file storage that can evolve to SQLite/cloud later
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { homedir } from 'os';
import type { CompassData, Decision, Belief, Pattern, Guardrail, OpenLoop } from '../types/index.js';

const COMPASS_DIR = join(homedir(), '.compass');
const DATA_FILE = join(COMPASS_DIR, 'data.json');

function ensureDir(): void {
  if (!existsSync(COMPASS_DIR)) {
    mkdirSync(COMPASS_DIR, { recursive: true });
  }
}

function getDefaultData(): CompassData {
  return {
    version: '0.1.0',
    lastUpdated: new Date().toISOString(),
    decisions: [],
    beliefs: [],
    patterns: [],
    guardrails: getDefaultGuardrails(),
    openLoops: [],
  };
}

function getDefaultGuardrails(): Guardrail[] {
  return [
    {
      id: 'guard-sleep',
      createdAt: new Date().toISOString(),
      trigger: 'sleep-deficit',
      condition: 'Less than 6 hours of sleep',
      action: 'Block high-impact decisions. Suggest: "Sleep on it."',
      enabled: true,
      timesTriggered: 0,
    },
    {
      id: 'guard-health',
      createdAt: new Date().toISOString(),
      trigger: 'health-issue',
      condition: 'Active health issue (pain, illness, fatigue)',
      action: 'Surface previous effective fixes. Block ego-driven decisions.',
      enabled: true,
      timesTriggered: 0,
    },
    {
      id: 'guard-emotional',
      createdAt: new Date().toISOString(),
      trigger: 'emotional-state',
      condition: 'High emotional state (anger, anxiety, excitement)',
      action: 'Add 24h cooling period for relationship/career decisions.',
      enabled: true,
      timesTriggered: 0,
    },
    {
      id: 'guard-fatigue',
      createdAt: new Date().toISOString(),
      trigger: 'decision-fatigue',
      condition: 'More than 5 decisions today',
      action: 'Defer non-urgent decisions to tomorrow.',
      enabled: true,
      timesTriggered: 0,
    },
  ];
}

export function loadData(): CompassData {
  ensureDir();

  if (!existsSync(DATA_FILE)) {
    const defaultData = getDefaultData();
    saveData(defaultData);
    return defaultData;
  }

  try {
    const raw = readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw) as CompassData;
  } catch {
    console.error('Error loading data, returning default');
    return getDefaultData();
  }
}

export function saveData(data: CompassData): void {
  ensureDir();
  data.lastUpdated = new Date().toISOString();
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ============================================
// DECISION OPERATIONS
// ============================================

export function saveDecision(decision: Decision): void {
  const data = loadData();
  const existingIndex = data.decisions.findIndex((d) => d.id === decision.id);

  if (existingIndex >= 0) {
    data.decisions[existingIndex] = decision;
  } else {
    data.decisions.push(decision);
  }

  saveData(data);
}

export function getDecision(id: string): Decision | undefined {
  const data = loadData();
  return data.decisions.find((d) => d.id === id);
}

export function getAllDecisions(): Decision[] {
  return loadData().decisions;
}

export function getDecisionsByDomain(domain: string): Decision[] {
  return loadData().decisions.filter((d) => d.domain === domain);
}

export function getDecisionsByTag(tag: string): Decision[] {
  return loadData().decisions.filter((d) => d.tags.includes(tag));
}

export function getPendingDecisions(): Decision[] {
  return loadData().decisions.filter((d) => d.status === 'pending' || d.status === 'revisit');
}

// ============================================
// BELIEF OPERATIONS
// ============================================

export function saveBelief(belief: Belief): void {
  const data = loadData();
  const existingIndex = data.beliefs.findIndex((b) => b.id === belief.id);

  if (existingIndex >= 0) {
    data.beliefs[existingIndex] = belief;
  } else {
    data.beliefs.push(belief);
  }

  saveData(data);
}

export function getBelief(id: string): Belief | undefined {
  const data = loadData();
  return data.beliefs.find((b) => b.id === id);
}

export function getAllBeliefs(): Belief[] {
  return loadData().beliefs;
}

export function getActiveBeliefs(): Belief[] {
  return loadData().beliefs.filter((b) => b.active);
}

export function getBeliefsByCategory(category: string): Belief[] {
  return loadData().beliefs.filter((b) => b.category === category);
}

// ============================================
// PATTERN OPERATIONS
// ============================================

export function savePattern(pattern: Pattern): void {
  const data = loadData();
  const existingIndex = data.patterns.findIndex((p) => p.id === pattern.id);

  if (existingIndex >= 0) {
    data.patterns[existingIndex] = pattern;
  } else {
    data.patterns.push(pattern);
  }

  saveData(data);
}

export function getAllPatterns(): Pattern[] {
  return loadData().patterns;
}

export function getActivePatterns(): Pattern[] {
  return loadData().patterns.filter((p) => p.active);
}

// ============================================
// GUARDRAIL OPERATIONS
// ============================================

export function getGuardrails(): Guardrail[] {
  return loadData().guardrails;
}

export function getActiveGuardrails(): Guardrail[] {
  return loadData().guardrails.filter((g) => g.enabled);
}

export function updateGuardrail(id: string, updates: Partial<Guardrail>): void {
  const data = loadData();
  const index = data.guardrails.findIndex((g) => g.id === id);

  if (index >= 0) {
    data.guardrails[index] = { ...data.guardrails[index], ...updates };
    saveData(data);
  }
}

// ============================================
// OPEN LOOP OPERATIONS
// ============================================

export function saveOpenLoop(loop: OpenLoop): void {
  const data = loadData();
  const existingIndex = data.openLoops.findIndex((l) => l.id === loop.id);

  if (existingIndex >= 0) {
    data.openLoops[existingIndex] = loop;
  } else {
    data.openLoops.push(loop);
  }

  saveData(data);
}

export function getActiveOpenLoops(): OpenLoop[] {
  return loadData().openLoops.filter((l) => l.status !== 'resolved');
}

// ============================================
// STATS
// ============================================

export function getStats(): {
  totalDecisions: number;
  pendingDecisions: number;
  totalBeliefs: number;
  totalPatterns: number;
  activeGuardrails: number;
  openLoops: number;
} {
  const data = loadData();
  return {
    totalDecisions: data.decisions.length,
    pendingDecisions: data.decisions.filter((d) => d.status === 'pending').length,
    totalBeliefs: data.beliefs.length,
    totalPatterns: data.patterns.length,
    activeGuardrails: data.guardrails.filter((g) => g.enabled).length,
    openLoops: data.openLoops.filter((l) => l.status !== 'resolved').length,
  };
}
