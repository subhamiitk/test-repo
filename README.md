# COMPASS

**Personal Decision OS** - Reduce thinking cost without reducing intelligence.

## Philosophy

Most productivity apps assume users lack discipline. COMPASS assumes you don't.

What you lack is:
- **Friction removal** - Too much thinking cost before action
- **Context continuity** - No persistent, evolving memory
- **Decision simplification** - Low-value decisions stealing high-value energy

COMPASS treats thinking as expensive, clarity as incremental, and you as a long-term system.

## Core Features

### 1. Decision Journal + Recall

Every decision you face is stored with:
- Context (what led to this)
- Choice and reasoning
- Reversibility and impact analysis
- Tags and domain

Next time you face something similar, COMPASS tells you:
> "You faced this before. Last time you chose X because Y. Still applies?"

### 2. Decision Compression Engine

For any question, it analyzes:
- Is this reversible?
- Is this high-impact?
- Is this aligned with long-term identity?

Then outputs:
- Default action
- Confidence level
- When to revisit

### 3. Thinking Mirror (Pattern Detection)

Reflects your patterns back:
- "You're seeking certainty again"
- "You tend to delay relationship decisions"
- "This is similar to X situation you regretted delaying"

Not judgmental. Just factual.

### 4. Persistent Beliefs & Preferences

Stores structured memory:
- Values you hold
- Lessons you've learned
- Things that didn't work for you
- Your preferences (health, work, relationships)

### 5. Health & Life Guardrails

Simple rules auto-applied:
- If sleep < 6h → block major decisions
- If health issue → surface previous effective fixes
- If emotional state elevated → 24h cooling period

## Installation

```bash
npm install
npm run build
```

## Usage

### Quick Decision

```bash
npm run dev decide --quick
# or
npm run dev decide -q
```

### Full Decision Flow

```bash
npm run dev decide
```

### Search Past Decisions

```bash
npm run dev recall "should I text her"
npm run dev recall -d relationships
npm run dev recall -t dating
```

### View Patterns (Thinking Mirror)

```bash
npm run dev reflect
```

### Manage Beliefs

```bash
# Add a belief
npm run dev belief --add

# List all beliefs
npm run dev belief --list

# List by category
npm run dev belief --list lesson
```

### Health Fixes

```bash
# Look up past fixes
npm run dev health constipation

# Record a new fix
npm run dev health --record
```

### View Status

```bash
npm run dev status
```

### Close a Decision

```bash
npm run dev close <decision-id>
```

## Data Storage

All data is stored locally at `~/.compass/data.json`.

## Commands

| Command | Alias | Description |
|---------|-------|-------------|
| `decide` | `d` | Start a new decision |
| `decide --quick` | `d -q` | Quick decision compression |
| `recall [query]` | `r` | Search past decisions |
| `reflect` | - | View patterns and insights |
| `belief` | `b` | Manage beliefs/preferences |
| `status` | `s` | View pending decisions |
| `health` | - | Health advice and fixes |
| `close <id>` | - | Close a decision |

## Decision Domains

- `career` - Work and professional
- `health` - Physical and mental health
- `relationships` - Personal relationships
- `finance` - Money decisions
- `learning` - Education and growth
- `creative` - Creative projects
- `daily` - Day-to-day choices
- `social` - Social interactions
- `travel` - Travel planning
- `research` - Research and exploration

## Belief Categories

- `value` - What matters to you
- `preference` - How you like things done
- `lesson` - Things learned from experience
- `constraint` - Personal limits/boundaries
- `health-rule` - Health-specific rules
- `relationship-rule` - Social/relationship rules

## The MVP Philosophy

This is the MVP: **Personal Decision Journal + Recall**

Every question you ask → store:
- context
- choice
- reasoning

Next time you ask similar → it says:
> "You faced this before. Last time you chose X because Y. Still applies?"

That alone removes 30-40% mental churn.

---

*Build an app that reduces your thinking cost without reducing your intelligence.*
