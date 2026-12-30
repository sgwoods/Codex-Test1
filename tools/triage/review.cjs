#!/usr/bin/env node
const { readFileSync } = require('node:fs');

const rules = [
  [/\b(crash(es|ed|ing)?|freezes?|data loss|won't load)\b/i, 'stability', 'high'],
  [/\b(bug|broken|error|not working)\b/i, 'bug', 'medium'],
  [/\b(audio|sound|music)\b/i, 'audio', 'medium'],
  [/\b(control(s)?|keyboard|joystick|gamepad)\b/i, 'controls', 'medium'],
  [/\b(suggestion|feature request|please add)\b/i, 'feature', 'low'],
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
    const text = key + '\n' + body;
    const [, category, suggestedPriority] = rules.find(([pattern]) => pattern.test(text))
      || [null, 'other', 'low'];
    return { category, suggestedPriority, duplicateGroup: groups.get(key) ?? null };
  });
}

try {
  console.log(JSON.stringify(review(JSON.parse(readFileSync(0, 'utf8')))));
} catch {
  // Parser diagnostics can contain private input.
  process.exitCode = 1;
}
