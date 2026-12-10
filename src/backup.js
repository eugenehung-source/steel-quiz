const FORMAT_ERROR = '格式不正確';
const REMINDER_MS = 3 * 24 * 60 * 60 * 1000;

export function exportBackup(history, now) {
  return JSON.stringify({
    app: 'steel-quiz', version: 1, exportedAt: now.toISOString(), history,
  });
}

function isValidRound(r) {
  return r !== null && typeof r === 'object'
    && typeof r.id === 'string' && r.id !== ''
    && Array.isArray(r.items);
}

export function mergeHistory(current, incoming) {
  const byId = new Map();
  for (const r of [...current, ...incoming]) {
    const existing = byId.get(r.id);
    if (!existing || r.items.length > existing.items.length) byId.set(r.id, r);
  }
  return [...byId.values()].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

export function needsBackupReminder({ lastBackupAt, firstAnswerAt, lastAnswerAt, now }) {
  if (!lastAnswerAt) return false;
  if (lastBackupAt && lastAnswerAt <= lastBackupAt) return false;
  const base = lastBackupAt ?? firstAnswerAt;
  return now.getTime() - new Date(base).getTime() > REMINDER_MS;
}

export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(FORMAT_ERROR);
  }
  if (data === null || typeof data !== 'object' || data.app !== 'steel-quiz'
    || !Array.isArray(data.history) || !data.history.every(isValidRound)) {
    throw new Error(FORMAT_ERROR);
  }
  return data.history;
}
