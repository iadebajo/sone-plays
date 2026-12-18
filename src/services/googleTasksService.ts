import { getAccessToken, googleSignIn, logout, initAuth, auth, GOOGLE_TASKS_SCOPES } from './googleDriveService';
import { User } from 'firebase/auth';

export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
  selfLink?: string;
}

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  completed?: string;
  updated?: string;
  deleted?: boolean;
  hidden?: boolean;
}

export interface DailyMission {
  id: string;
  taskId?: string; // ID of the task in Google Tasks once synced
  taskListId?: string;
  title: string;
  description: string;
  gameId?: string;
  category: 'gameplay' | 'play_to_earn' | 'level' | 'arcade' | 'custom';
  currentValue: number;
  targetValue: number;
  unit: string;
  cashReward: number; // in USD ($)
  coinsReward: number;
  xpReward: number;
  completed: boolean;
  claimed: boolean;
  dueString?: string;
  lastSyncedAt?: string;
  isCustom?: boolean;
}

const GAMING_LIST_TITLE = 'SonePlays Gaming Missions';

/**
 * Fetch all task lists from Google Tasks
 */
export const listTaskLists = async (): Promise<GoogleTaskList[]> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Tasks. Please sign in with Google.');

  const res = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Tasks API Error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return (data.items || []) as GoogleTaskList[];
};

/**
 * Create a new task list
 */
export const createTaskList = async (title: string): Promise<GoogleTaskList> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Tasks.');

  const res = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create task list (${res.status}): ${errText}`);
  }

  return await res.json();
};

/**
 * Get or automatically create the dedicated SonePlays gaming mission task list
 */
export const getOrCreateGamingTaskList = async (): Promise<GoogleTaskList> => {
  const lists = await listTaskLists();
  const existing = lists.find(
    l => l.title === GAMING_LIST_TITLE || l.title.toLowerCase().includes('soneplay') || l.title.toLowerCase().includes('gaming missions')
  );

  if (existing) {
    return existing;
  }

  // Create dedicated gaming mission list
  return await createTaskList(GAMING_LIST_TITLE);
};

/**
 * List tasks in a given task list
 */
export const listTasks = async (taskListId: string): Promise<GoogleTaskItem[]> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Tasks.');

  const res = await fetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks?showCompleted=true&showHidden=true`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to list tasks (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return (data.items || []) as GoogleTaskItem[];
};

/**
 * Insert a task into a task list
 */
export const insertTask = async (
  taskListId: string,
  task: { title: string; notes?: string; due?: string; status?: 'needsAction' | 'completed' }
): Promise<GoogleTaskItem> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Tasks.');

  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: task.title,
      notes: task.notes,
      due: task.due,
      status: task.status || 'needsAction',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to insert task (${res.status}): ${errText}`);
  }

  return await res.json();
};

/**
 * Update / Patch a task (title, notes, status, etc.)
 */
export const patchTask = async (
  taskListId: string,
  taskId: string,
  updates: Partial<GoogleTaskItem>
): Promise<GoogleTaskItem> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Tasks.');

  const res = await fetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to update task (${res.status}): ${errText}`);
  }

  return await res.json();
};

/**
 * Delete a task
 */
export const deleteTask = async (taskListId: string, taskId: string): Promise<void> => {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Tasks.');

  const res = await fetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!res.ok && res.status !== 204) {
    const errText = await res.text();
    throw new Error(`Failed to delete task (${res.status}): ${errText}`);
  }
};

/**
 * Format notes string with progress bar and rewards for Google Tasks notes field
 */
export const formatMissionNotes = (mission: DailyMission): string => {
  const pct = Math.min(100, Math.round((mission.currentValue / mission.targetValue) * 100));
  const fullBlocks = Math.round(pct / 10);
  const emptyBlocks = 10 - fullBlocks;
  const bar = '▓'.repeat(fullBlocks) + '░'.repeat(emptyBlocks);

  const statusLabel = mission.completed ? 'COMPLETED' : 'IN PROGRESS';
  const claimedLabel = mission.claimed ? 'Claimed in SonePlays' : 'Unclaimed Reward Waiting';

  return `[SonePlays Gaming Mission]
Status: ${statusLabel}
Progress: [${bar}] ${pct}% (${mission.currentValue}/${mission.targetValue} ${mission.unit})
Bounty Rewards: +$${mission.cashReward.toFixed(2)} USD • +${mission.coinsReward} Coins • +${mission.xpReward} XP
Claim Status: ${claimedLabel}
Details: ${mission.description}
(Auto-synced with SonePlays Google Play Games app)`;
};

/**
 * Sync missions with Google Tasks list:
 * - Finds existing tasks matching mission titles
 * - Inserts tasks if missing
 * - Updates notes and completion status
 */
export const syncMissionsToGoogleTasks = async (
  taskListId: string,
  missions: DailyMission[]
): Promise<{ syncedMissions: DailyMission[]; count: number }> => {
  const existingTasks = await listTasks(taskListId);
  const updatedMissions: DailyMission[] = [];
  let syncCount = 0;

  for (const mission of missions) {
    const matchingTask = existingTasks.find(
      t => t.id === mission.taskId || t.title.toLowerCase().trim() === mission.title.toLowerCase().trim()
    );

    const notes = formatMissionNotes(mission);
    const targetStatus = mission.completed ? 'completed' : 'needsAction';

    if (matchingTask) {
      // Update existing task
      const updated = await patchTask(taskListId, matchingTask.id, {
        notes,
        status: targetStatus,
      });
      updatedMissions.push({
        ...mission,
        taskId: updated.id,
        taskListId,
        lastSyncedAt: new Date().toISOString(),
      });
      syncCount++;
    } else {
      // Create new task in Google Tasks
      const created = await insertTask(taskListId, {
        title: mission.title,
        notes,
        status: targetStatus,
      });
      updatedMissions.push({
        ...mission,
        taskId: created.id,
        taskListId,
        lastSyncedAt: new Date().toISOString(),
      });
      syncCount++;
    }
  }

  return { syncedMissions: updatedMissions, count: syncCount };
};

export { getAccessToken, googleSignIn, logout, initAuth, auth, GOOGLE_TASKS_SCOPES };
