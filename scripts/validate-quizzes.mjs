import fs from 'node:fs';
import path from 'node:path';

const TOPIC_01_DIR = path.resolve(process.cwd(), 'src/data/topic-01');
const TOPIC_02_DIR = path.resolve(process.cwd(), 'src/data/topic-02/quizzes');
const SLUG_FILE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*\.json$/;

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateTopic01Quiz(filename, data) {
  const errors = [];
  const prefix = `src/data/topic-01/${filename}`;

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return [`${prefix}: root value must be a JSON object`];
  }

  for (const field of ['slug', 'title', 'heading', 'subtitle', 'footerText']) {
    if (!isNonEmptyString(data[field])) {
      errors.push(`${prefix}: "${field}" must be a non-empty string`);
    }
  }

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    errors.push(`${prefix}: "questions" must be a non-empty array`);
    return errors;
  }

  const seenIds = new Set();

  data.questions.forEach((question, index) => {
    const qPrefix = `${prefix} -> questions[${index}]`;
    if (!question || typeof question !== 'object' || Array.isArray(question)) {
      errors.push(`${qPrefix}: must be an object`);
      return;
    }

    if (!Number.isInteger(question.id) || question.id <= 0) {
      errors.push(`${qPrefix}: "id" must be a positive integer`);
    } else if (seenIds.has(question.id)) {
      errors.push(`${qPrefix}: duplicate question id "${question.id}"`);
    } else {
      seenIds.add(question.id);
    }

    for (const field of ['clue', 'answer', 'hint']) {
      if (!isNonEmptyString(question[field])) {
        errors.push(`${qPrefix}: "${field}" must be a non-empty string`);
      }
    }

    for (const field of ['sentenceBefore', 'sentenceAfter']) {
      if (typeof question[field] !== 'string') {
        errors.push(`${qPrefix}: "${field}" must be a string`);
      }
    }
  });

  return errors;
}

function validateTopic02Quiz(filename, data) {
  const errors = [];
  const prefix = `src/data/topic-02/quizzes/${filename}`;

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return [`${prefix}: root value must be a JSON object`];
  }

  for (const field of ['title', 'subtitle', 'description']) {
    if (!isNonEmptyString(data[field])) {
      errors.push(`${prefix}: "${field}" must be a non-empty string`);
    }
  }

  if (data.passage !== undefined) {
    if (!data.passage || typeof data.passage !== 'object' || Array.isArray(data.passage)) {
      errors.push(`${prefix}: "passage" must be an object when provided`);
    } else {
      if (!isNonEmptyString(data.passage.title)) {
        errors.push(`${prefix}: "passage.title" must be a non-empty string`);
      }
      if (
        !Array.isArray(data.passage.paragraphs) ||
        data.passage.paragraphs.length === 0 ||
        !data.passage.paragraphs.every(isNonEmptyString)
      ) {
        errors.push(`${prefix}: "passage.paragraphs" must be a non-empty array of strings`);
      }
    }
  }

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    errors.push(`${prefix}: "questions" must be a non-empty array`);
    return errors;
  }

  const seenIds = new Set();

  data.questions.forEach((question, index) => {
    const qPrefix = `${prefix} -> questions[${index}]`;
    if (!question || typeof question !== 'object' || Array.isArray(question)) {
      errors.push(`${qPrefix}: must be an object`);
      return;
    }

    if (!Number.isInteger(question.id) || question.id <= 0) {
      errors.push(`${qPrefix}: "id" must be a positive integer`);
    } else if (seenIds.has(question.id)) {
      errors.push(`${qPrefix}: duplicate question id "${question.id}"`);
    } else {
      seenIds.add(question.id);
    }

    for (const field of ['skill', 'question', 'explanation']) {
      if (!isNonEmptyString(question[field])) {
        errors.push(`${qPrefix}: "${field}" must be a non-empty string`);
      }
    }

    if (
      !Array.isArray(question.options) ||
      question.options.length < 2 ||
      question.options.length > 6 ||
      !question.options.every(isNonEmptyString)
    ) {
      errors.push(`${qPrefix}: "options" must be an array of 2 to 6 non-empty strings`);
    } else if (
      !Number.isInteger(question.correctIndex) ||
      question.correctIndex < 0 ||
      question.correctIndex >= question.options.length
    ) {
      errors.push(
        `${qPrefix}: "correctIndex" must be an integer between 0 and ${question.options.length - 1}`
      );
    }

    if (question.hint !== undefined) {
      if (!question.hint || typeof question.hint !== 'object' || Array.isArray(question.hint)) {
        errors.push(`${qPrefix}: "hint" must be an object when provided`);
      } else {
        if (!isNonEmptyString(question.hint.en)) {
          errors.push(`${qPrefix}: "hint.en" must be a non-empty string`);
        }
        if (question.hint.zh !== undefined && !isNonEmptyString(question.hint.zh)) {
          errors.push(`${qPrefix}: "hint.zh" must be a non-empty string when provided`);
        }
      }
    }
  });

  return errors;
}

function validateDirectory(dirPath, label, validator) {
  if (!fs.existsSync(dirPath)) {
    return { errors: [`Quiz data directory not found: ${dirPath}`], files: [], totalQuestions: 0 };
  }

  const files = fs
    .readdirSync(dirPath)
    .filter((name) => name.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  if (files.length === 0) {
    return { errors: [`No quiz JSON files found in ${label}.`], files: [], totalQuestions: 0 };
  }

  const errors = [];
  let totalQuestions = 0;

  for (const file of files) {
    if (!SLUG_FILE_PATTERN.test(file)) {
      errors.push(
        `${label}/${file}: filename must use lowercase letters, digits, and hyphens (e.g., quiz-01.json)`
      );
    }

    const filePath = path.join(dirPath, file);
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (error) {
      errors.push(`${label}/${file}: invalid JSON (${error.message})`);
      continue;
    }

    const fileErrors = validator(file, parsed);
    if (fileErrors.length > 0) {
      errors.push(...fileErrors);
    } else {
      totalQuestions += parsed.questions.length;
    }
  }

  return { errors, files, totalQuestions };
}

const topic01 = validateDirectory(TOPIC_01_DIR, 'src/data/topic-01', validateTopic01Quiz);
const topic02 = validateDirectory(TOPIC_02_DIR, 'src/data/topic-02/quizzes', validateTopic02Quiz);
const allErrors = [...topic01.errors, ...topic02.errors];

if (allErrors.length > 0) {
  console.error('Quiz data validation failed:\n');
  for (const error of allErrors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

console.log(
  `Validated topic-01 (${topic01.files.length} files, ${topic01.totalQuestions} questions) and topic-02 (${topic02.files.length} files, ${topic02.totalQuestions} questions).`
);
