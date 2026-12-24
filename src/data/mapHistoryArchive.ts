import type { StudyTask } from './studyTypes';

const ARCHIVE_STORAGE_KEY = 'catalyst_map_history_archive_v1';

interface ArchivePayload {
  version: 1;
  tasksById: Record<string, StudyTask>;
  updatedAt: string;
}

function readArchive(): ArchivePayload {
  try {
    const raw = window.localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ArchivePayload>;
      if (parsed && typeof parsed.tasksById === 'object' && parsed.tasksById !== null) {
        return {
          version: 1,
          tasksById: parsed.tasksById,
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }
  } catch {
    // ignore storage read errors
  }
  return { version: 1, tasksById: {}, updatedAt: new Date().toISOString() };
}

function writeArchive(payload: ArchivePayload): void {
  try {
    window.localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Safely persists all live tasks into the permanent map history archive without deleting past entries.
 * Weekly and monthly maps always retain their historical records.
 */
export function syncTasksToArchive(liveTasks: StudyTask[]): void {
  if (!Array.isArray(liveTasks) || liveTasks.length === 0) return;
  const archive = readArchive();
  let changed = false;

  for (const task of liveTasks) {
    if (!task || !task.id || task.inboxUnscheduled) continue;
    const prev = archive.tasksById[task.id];
    if (
      !prev ||
      prev.completed !== task.completed ||
      prev.title !== task.title ||
      prev.dateStr !== task.dateStr ||
      prev.startTime !== task.startTime ||
      prev.endTime !== task.endTime ||
      prev.category !== task.category
    ) {
      archive.tasksById[task.id] = { ...task };
      changed = true;
    }
  }

  if (changed) {
    archive.updatedAt = new Date().toISOString();
    writeArchive(archive);
  }
}

/**
 * Returns live tasks merged with permanently archived historical tasks.
 * Live tasks always take precedence for any shared ID so real-time toggling works accurately.
 */
export function getMergedMapTasks(liveTasks: StudyTask[]): StudyTask[] {
  const archive = readArchive();
  const byId = new Map<string, StudyTask>();

  for (const [id, task] of Object.entries(archive.tasksById)) {
    byId.set(id, task);
  }
  for (const task of liveTasks || []) {
    if (!task || !task.id) continue;
    byId.set(task.id, task);
  }

  return Array.from(byId.values());
}

export function getArchiveStats(liveTasks: StudyTask[] = []): {
  totalTasksSaved: number;
  totalCompletedSaved: number;
  totalDaysSaved: number;
} {
  const merged = getMergedMapTasks(liveTasks).filter(
    (t) => !t.inboxUnscheduled && t.category !== 'sleep' && !t.isFreeTime
  );
  const days = new Set<string>();
  let completed = 0;
  for (const t of merged) {
    if (t.dateStr) days.add(t.dateStr);
    if (t.completed) completed += 1;
  }
  return {
    totalTasksSaved: merged.length,
    totalCompletedSaved: completed,
    totalDaysSaved: days.size,
  };
}
