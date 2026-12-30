#!/usr/bin/env node
const { readFileSync } = require('node:fs');

const rules = [
  [/\b(security|breach|data loss|account takeover|outage)\b/i, 'private-review', 'P0'],
  [/\b(crash(es|ed|ing)?|freezes?|won't load|cannot sign in)\b/i, 'stability', 'P1'],
  [/\b(audio|sound|music)\b/i, 'audio', 'P2'],
  [/\b(control(s)?|keyboard|joystick|gamepad)\b/i, 'controls', 'P2'],
  [/\b(typo|cosmetic)\b/i, 'polish', 'P3'],
  [/\b(bug|broken|error|not working)\b/i, 'bug', 'P2'],
  [/\b(suggestion|feature request|please add)\b/i, 'feature', 'P4'],
];

function review(records) {
  if (!Array.isArray(records)) throw new TypeError();
  const counts = new Map();
  const groups = new Map();
  const keys = records.map(({ subject, body }) => {
    if (typeof subject !== 'string' || typeof body !== 'string') throw new TypeError();
    const key = subject.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu, ' ');
    counts.set(key, (counts.get(key) || 0) + 1);
    return key;
  });
  return records.map(({ body }, i) => {
    const key = keys[i];
    if (key && counts.get(key) > 1 && !groups.has(key)) groups.set(key, groups.size + 1);
    const text = key.replace(/^\[bug report\]\s*/, '') + '\n' + body;
    const [, category, suggestedPriority] = rules.find(([pattern]) => pattern.test(text))
      || [null, key.startsWith('[bug report]')?'bug':'other', 'P2'];
    return { category, suggestedPriority, duplicateGroup: groups.get(key) ?? null };
  });
}

try {
  console.log(JSON.stringify(review(JSON.parse(readFileSync(0, 'utf8')))));
} catch {
  // Parser diagnostics can contain private input.
  process.exitCode = 1;
}
