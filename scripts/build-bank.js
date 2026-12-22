const fs = require('node:fs');
const path = require('node:path');
const { norm, match } = require('../public/rules');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const ENTITIES_DIR = path.join(DATA_DIR, 'entities');
const QUESTIONS_DIR = path.join(DATA_DIR, 'questions');
const META_PATH = path.join(DATA_DIR, 'meta.json');
const OUT_PATH = path.join(ROOT, 'bank.json');

const TIERS = ['common', 'uncommon', 'rare', 'mythic', 'legendary'];
const CATEGORIES = ['casts', 'letters', 'themes', 'specific'];
const ENTITY_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readJson(filePath, errors) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in ${path.relative(ROOT, filePath)}: ${err.message}`);
    return null;
  }
}

function collectJsonFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsonFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(full);
    }
  }
  return results.sort();
}

function validateAliases(label, canonicalName, aliases, errors) {
  if (!Array.isArray(aliases)) {
    errors.push(`${label}: aliases must be an array of strings.`);
    return;
  }
  const seen = new Map([[norm(canonicalName), canonicalName]]);
  for (const alias of aliases) {
    if (typeof alias !== 'string' || !alias.trim()) {
      errors.push(`${label}: alias must be a non-empty string.`);
      continue;
    }
    const key = norm(alias);
    if (!key) {
      errors.push(`${label}: alias "${alias}" normalizes to empty text.`);
      continue;
    }
    if (seen.has(key)) {
      errors.push(`${label}: duplicate normalized alias "${alias}" (conflicts with "${seen.get(key)}").`);
      continue;
    }
    seen.set(key, alias);
  }
}

function edits(a, b) {
  const M = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => i || j)
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      M[i][j] = Math.min(
        M[i - 1][j] + 1,
        M[i][j - 1] + 1,
        M[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1])
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        M[i][j] = Math.min(M[i][j], M[i - 2][j - 2] + 1);
      }
    }
  }
  return M[a.length][b.length];
}

function buildBank({ report = false } = {}) {
  const errors = [];
  const meta = readJson(META_PATH, errors);
  if (!isPlainObject(meta)) {
    errors.push('data/meta.json must be a JSON object with version and rarityBasis.');
  }

  // Load and validate shared entity catalog
  const entities = new Map();
  const entitySources = new Map();
  if (!fs.existsSync(ENTITIES_DIR)) {
    errors.push('Missing data/entities directory.');
  } else {
    for (const file of collectJsonFiles(ENTITIES_DIR)) {
      const rel = path.relative(ROOT, file);
      const data = readJson(file, errors);
      if (!data) continue;
      if (!isPlainObject(data)) {
        errors.push(`${rel}: must be a JSON object mapping entity IDs to { name, aliases }.`);
        continue;
      }
      for (const [id, entry] of Object.entries(data)) {
        if (!ENTITY_ID_RE.test(id)) {
          errors.push(`${rel}: invalid entity ID "${id}". Use lowercase letters, numbers, and hyphens.`);
          continue;
        }
        if (entities.has(id)) {
          errors.push(`Duplicate entity ID "${id}" in ${rel} (already defined in ${entitySources.get(id)}).`);
          continue;
        }
        if (!isPlainObject(entry)) {
          errors.push(`${rel} [${id}]: entity entry must be an object with name and aliases.`);
          continue;
        }
        if (typeof entry.name !== 'string' || !entry.name.trim()) {
          errors.push(`${rel} [${id}]: name must be a non-empty string.`);
          continue;
        }
        if (!norm(entry.name)) {
          errors.push(`${rel} [${id}]: name "${entry.name}" normalizes to empty text.`);
          continue;
        }
        const aliases = entry.aliases ?? [];
        validateAliases(`${rel} [${id}]`, entry.name, aliases, errors);
        entities.set(id, { name: entry.name, aliases });
        entitySources.set(id, rel);
      }
    }
  }

  // Load question files in deterministic category order so daily scheduling stays stable
  const questionFiles = [];
  if (!fs.existsSync(QUESTIONS_DIR)) {
    errors.push('Missing data/questions directory.');
  } else {
    const allFiles = collectJsonFiles(QUESTIONS_DIR);
    for (const cat of CATEGORIES) {
      const preferred = path.join(QUESTIONS_DIR, `${cat}.json`);
      if (allFiles.includes(preferred)) questionFiles.push(preferred);
    }
    for (const file of allFiles) {
      if (!questionFiles.includes(file)) questionFiles.push(file);
    }
  }

  const prompts = [];
  const questionIds = new Map();
  const fuzzyWarnings = [];

  for (const file of questionFiles) {
    const rel = path.relative(ROOT, file);
    const list = readJson(file, errors);
    if (!list) continue;
    if (!Array.isArray(list)) {
      errors.push(`${rel}: must be a JSON array of questions.`);
      continue;
    }

    for (let idx = 0; idx < list.length; idx++) {
      const q = list[idx];
      const qLabel = `${rel} #${idx + 1}`;
      if (!isPlainObject(q)) {
        errors.push(`${qLabel}: question must be an object.`);
        continue;
      }
      if (typeof q.id !== 'string' || !q.id.trim()) {
        errors.push(`${qLabel}: id must be a non-empty string.`);
        continue;
      }
      if (questionIds.has(q.id)) {
        errors.push(`Duplicate question ID "${q.id}" in ${rel} (already defined in ${questionIds.get(q.id)}).`);
        continue;
      }
      questionIds.set(q.id, rel);

      if (!CATEGORIES.includes(q.category)) {
        errors.push(`Question "${q.id}" (${rel}): invalid category "${q.category}". Expected one of ${CATEGORIES.join(', ')}.`);
      }
      if (typeof q.prompt !== 'string' || !q.prompt.trim()) {
        errors.push(`Question "${q.id}" (${rel}): prompt must be a non-empty string.`);
      }
      if (!isPlainObject(q.answers)) {
        errors.push(`Question "${q.id}" (${rel}): answers must be an object grouped by rarity.`);
        continue;
      }

      for (const key of Object.keys(q.answers)) {
        if (!TIERS.includes(key)) {
          errors.push(`Question "${q.id}" (${rel}): invalid rarity "${key}". Expected one of ${TIERS.join(', ')}.`);
        }
      }

      const seenInQuestion = new Map(); // entityId -> rarity
      const resolvedAnswers = [];

      for (const tier of TIERS) {
        const ids = q.answers[tier];
        if (ids === undefined) {
          errors.push(`Question "${q.id}" (${rel}): missing rarity group "${tier}".`);
          continue;
        }
        if (!Array.isArray(ids)) {
          errors.push(`Question "${q.id}" (${rel}): answers.${tier} must be an array of entity IDs.`);
          continue;
        }
        for (const entityId of ids) {
          if (typeof entityId !== 'string' || !entityId.trim()) {
            errors.push(`Question "${q.id}" (${rel}): answers.${tier} contains a non-string or empty entity ID.`);
            continue;
          }
          if (seenInQuestion.has(entityId)) {
            const prevTier = seenInQuestion.get(entityId);
            if (prevTier === tier) {
              errors.push(`Question "${q.id}" (${rel}): entity "${entityId}" is duplicated inside "${tier}".`);
            } else {
              errors.push(`Question "${q.id}" (${rel}): entity "${entityId}" appears in multiple rarity groups ("${prevTier}" and "${tier}").`);
            }
            continue;
          }
          seenInQuestion.set(entityId, tier);

          const entity = entities.get(entityId);
          if (!entity) {
            errors.push(`Question "${q.id}" (${rel}): missing entity reference "${entityId}" in answers.${tier}.`);
            continue;
          }

          let name = entity.name;
          if (q.nameOverrides !== undefined) {
            if (!isPlainObject(q.nameOverrides)) {
              errors.push(`Question "${q.id}" (${rel}): nameOverrides must be an object.`);
            } else if (Object.hasOwn(q.nameOverrides, entityId)) {
              const overrideName = q.nameOverrides[entityId];
              if (typeof overrideName !== 'string' || !overrideName.trim() || !norm(overrideName)) {
                errors.push(`Question "${q.id}" (${rel}): nameOverrides["${entityId}"] must be a non-empty string.`);
              } else {
                name = overrideName;
              }
            }
          }

          let aliases = entity.aliases;
          if (q.aliasOverrides !== undefined) {
            if (!isPlainObject(q.aliasOverrides)) {
              errors.push(`Question "${q.id}" (${rel}): aliasOverrides must be an object.`);
            } else if (Object.hasOwn(q.aliasOverrides, entityId)) {
              const overrideAliases = q.aliasOverrides[entityId];
              validateAliases(`Question "${q.id}" aliasOverrides["${entityId}"]`, name, overrideAliases, errors);
              if (Array.isArray(overrideAliases)) aliases = overrideAliases;
            }
          }

          resolvedAnswers.push({ name, aliases: [...aliases], rarity: tier });
        }
      }

      if (isPlainObject(q.aliasOverrides)) {
        for (const id of Object.keys(q.aliasOverrides)) {
          if (!seenInQuestion.has(id)) {
            errors.push(`Question "${q.id}" (${rel}): aliasOverrides references "${id}", which is not in this question's answers.`);
          }
        }
      }
      if (isPlainObject(q.nameOverrides)) {
        for (const id of Object.keys(q.nameOverrides)) {
          if (!seenInQuestion.has(id)) {
            errors.push(`Question "${q.id}" (${rel}): nameOverrides references "${id}", which is not in this question's answers.`);
          }
        }
      }

      if (seenInQuestion.size === 0) {
        errors.push(`Question "${q.id}" (${rel}): question has no answers.`);
      } else {
        for (const tier of TIERS) {
          if (!Array.isArray(q.answers[tier]) || q.answers[tier].length === 0) {
            errors.push(`Question "${q.id}" (${rel}): rarity group "${tier}" is empty.`);
          }
        }
      }

      // Detect exact alias collisions within this question (including nameOverrides vs inherited aliases)
      const wordOwner = new Map();
      const allWords = [];
      for (const ans of resolvedAnswers) {
        const ownSeen = new Map();
        for (const word of [ans.name, ...ans.aliases]) {
          const nw = norm(word);
          if (!nw) continue;
          if (ownSeen.has(nw)) {
            errors.push(
              `Question "${q.id}" (${rel}): answer "${ans.name}" has duplicate normalized alias "${word}" (conflicts with "${ownSeen.get(nw)}").`
            );
            continue;
          }
          ownSeen.set(nw, word);
          if (wordOwner.has(nw) && wordOwner.get(nw) !== ans.name) {
            errors.push(
              `Question "${q.id}" (${rel}): ambiguous alias "${word}" matches both "${wordOwner.get(nw)}" and "${ans.name}".`
            );
          } else {
            wordOwner.set(nw, ans.name);
          }
          allWords.push({ ans: ans.name, word, nw });
        }
      }

      // Ensure every canonical name and alias resolves back to its own answer via game match()
      const builtQuestion = {
        id: q.id,
        category: q.category,
        prompt: q.prompt,
        answers: resolvedAnswers,
      };
      const canonicalMap = new Map();
      const aliasMap = new Map();
      for (const ans of resolvedAnswers) {
        const ck = norm(ans.name);
        if (ck) {
          if (!canonicalMap.has(ck)) canonicalMap.set(ck, new Set());
          canonicalMap.get(ck).add(ans);
        }
        for (const alias of ans.aliases) {
          const ak = norm(alias);
          if (ak) {
            if (!aliasMap.has(ak)) aliasMap.set(ak, new Set());
            aliasMap.get(ak).add(ans);
          }
        }
      }
      if (resolvedAnswers.length <= 400) {
        for (const ans of resolvedAnswers) {
          for (const word of [ans.name, ...ans.aliases]) {
            const result = match(builtQuestion, word);
            if (!result.ans || norm(result.ans.name) !== norm(ans.name)) {
              errors.push(`Question "${q.id}" (${rel}): input "${word}" does not unambiguously match "${ans.name}".`);
            }
          }
        }
      } else {
        for (const ans of resolvedAnswers) {
          for (const word of [ans.name, ...ans.aliases]) {
            const nw = norm(word);
            if (!nw) {
              errors.push(`Question "${q.id}" (${rel}): input "${word}" does not unambiguously match "${ans.name}".`);
              continue;
            }
            const cHits = canonicalMap.get(nw);
            const aHits = aliasMap.get(nw);
            const matched =
              cHits?.size === 1 ? [...cHits][0]
              : !cHits && aHits?.size === 1 ? [...aHits][0]
              : null;
            if (!matched || norm(matched.name) !== norm(ans.name)) {
              errors.push(`Question "${q.id}" (${rel}): input "${word}" does not unambiguously match "${ans.name}".`);
            }
          }
        }
      }

      // Report within-question fuzzy near-collisions separately as non-fatal diagnostics when --report is passed
      if (report) {
        for (let i = 0; i < allWords.length; i++) {
          for (let j = i + 1; j < allWords.length; j++) {
            if (allWords[i].ans === allWords[j].ans) continue;
            const a = allWords[i].nw;
            const b = allWords[j].nw;
            const len = Math.min(a.length, b.length);
            const cap = len < 4 ? 0 : len < 8 ? 1 : len < 13 ? 2 : 3;
            if (!cap || Math.abs(a.length - b.length) > cap) continue;
            const dist = edits(a, b);
            if (dist <= cap && dist * 4 <= Math.max(a.length, b.length)) {
              fuzzyWarnings.push(
                `${q.id}: "${allWords[i].word}" (${allWords[i].ans}) <-> "${allWords[j].word}" (${allWords[j].ans}) [distance=${dist}]`
              );
            }
          }
        }
      }

      prompts.push(builtQuestion);
    }
  }

  return {
    bank: {
      version: meta?.version ?? 1,
      rarityBasis: meta?.rarityBasis ?? 'editorial',
      prompts,
    },
    entityCount: entities.size,
    questionCount: prompts.length,
    answerCount: prompts.reduce((sum, q) => sum + q.answers.length, 0),
    errors,
    fuzzyWarnings,
  };
}

function main() {
  const args = new Set(process.argv.slice(2));
  const checkOnly = args.has('--check');
  const report = args.has('--report');

  const result = buildBank({ report });
  if (result.errors.length) {
    console.error(`Bank validation failed with ${result.errors.length} error(s):`);
    for (const err of result.errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  const serialized = JSON.stringify(result.bank, null, 2) + '\n';
  if (checkOnly) {
    if (!fs.existsSync(OUT_PATH)) {
      console.error('Generated bank.json is missing. Run "npm run build-bank" to generate it.');
      process.exit(1);
    }
    const existing = fs.readFileSync(OUT_PATH, 'utf8');
    if (existing !== serialized) {
      console.error('Generated bank.json is out of date. Run "npm run build-bank" to regenerate it.');
      process.exit(1);
    }
    console.log(`Bank valid and up to date (${result.questionCount} questions, ${result.entityCount} unique entities, ${result.answerCount} answer entries).`);
  } else {
    fs.writeFileSync(OUT_PATH, serialized);
    console.log(`Generated bank.json (${result.questionCount} questions, ${result.entityCount} unique entities, ${result.answerCount} answer entries).`);
  }

  if (report && result.fuzzyWarnings.length) {
    console.log(`Non-fatal fuzzy proximity notices (${result.fuzzyWarnings.length}):`);
    for (const warning of result.fuzzyWarnings) console.log(`  - ${warning}`);
  }
}

if (require.main === module) {
  main();
}

module.exports = { buildBank };
