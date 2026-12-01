/**
 * Generates data-tasks-steps-1/2/3.js from scripts/task-steps-source.cjs.
 * Usage: node scripts/build-task-steps.cjs
 */
const fs = require('fs');
const src = require('./task-steps-source.cjs');
const TITLES = { 1: 'DataTaskStepsDaily', 2: 'DataTaskStepsCleaning', 3: 'DataTaskStepsOccasional' };
const ORDER = ['de', 'en', 'es', 'el', 'fr', 'it'];

for (const part of [1, 2, 3]) {
  const tasks = Object.entries(src[part]).map(([name, langs]) => {
    const body = ORDER.map(l => `    ${l}: [\n${langs[l].map((s, i) => `      ${JSON.stringify(`${i + 1}. ${s}`)}`).join(',\n')}\n    ]`).join(',\n');
    return `  ${JSON.stringify(name)}: {\n${body}\n  }`;
  }).join(',\n');
  const n = `TASK_STEPS_DATABASE_PART${part}`;
  fs.writeFileSync(`data-tasks-steps-${part}.js`, `/**
 * @file data-tasks-steps-${part}.js
 * @module ${TITLES[part]}
 * @description
 * Vorgeschlagene Aufgabenschritte (DE, EN, ES, EL, FR, IT).
 * GENERATED from scripts/task-steps-source.cjs by scripts/build-task-steps.cjs - edit the source, not this file.
 */
const ${n} = {
${tasks}
};

window.${n} = ${n};
globalThis.${n} = ${n};
`);
}
