import {
  DEFAULT_HYDRATION_STATE,
  mergeHydrationStates,
} from "@/lib/studio/hydration";
import { migrateLegacyWidgetCoords } from "@/lib/studio/canvasCoords";
import {
  BUILTIN_SCENES,
  COMPANION_ROSTER,
  DEFAULT_WIDGETS,
  FONT_CHOICES,
  INITIAL_STUDIO_STATE,
  STUDIO_THEMES,
} from "@/lib/studio/presets";
import type {
  CompanionId,
  StudioPersistedState,
  StudySessionLog,
  TaskItem,
  TimerInstanceConfig,
  WidgetLayoutItem,
} from "@/types/studio";

export const STUDIO_STORAGE_KEY = "parth_study_studio_v6";

export function studioStorageKeyForUser(uid?: string | null): string {
  return uid ? `${STUDIO_STORAGE_KEY}_uid_${uid}` : STUDIO_STORAGE_KEY;
}

export function normalizeAndMigrateWidgets(
  rawWidgets: Array<Partial<WidgetLayoutItem> & { id: string }>
): WidgetLayoutItem[] {
  const byId = new Map<string, WidgetLayoutItem>();
  for (const raw of rawWidgets) {
    if (!raw || typeof raw.id !== "string" || !raw.kind) continue;
    const coords = migrateLegacyWidgetCoords(raw);
    const width =
      typeof raw.width === "number" && Number.isFinite(raw.width) && raw.width > 40
        ? raw.width
        : 300;
    const height =
      typeof raw.height === "number" && Number.isFinite(raw.height) && raw.height > 40
        ? raw.height
        : 140;
    byId.set(raw.id, {
      id: raw.id,
      kind: raw.kind,
      title: typeof raw.title === "string" && raw.title.trim() ? raw.title : raw.kind,
      showTitle: typeof raw.showTitle === "boolean" ? raw.showTitle : undefined,
      visible: typeof raw.visible === "boolean" ? raw.visible : true,
      x: coords.x,
      y: coords.y,
      width,
      height,
      zIndex: typeof raw.zIndex === "number" ? raw.zIndex : 20,
      sizePreset: raw.sizePreset ?? "M",
      locked: Boolean(raw.locked),
      appearance: raw.appearance,
      mobile:
        raw.mobile &&
        typeof raw.mobile.x === "number" &&
        typeof raw.mobile.y === "number"
          ? {
              x: raw.mobile.x,
              y: raw.mobile.y,
              width: raw.mobile.width || width,
              height: raw.mobile.height || height,
              visible:
                typeof raw.mobile.visible === "boolean" ? raw.mobile.visible : undefined,
            }
          : undefined,
    });
  }
  for (const def of DEFAULT_WIDGETS) {
    if (!byId.has(def.id)) {
      byId.set(def.id, def);
    }
  }
  return Array.from(byId.values());
}

export function mergeMissingDefaultWidgets(
  saved: WidgetLayoutItem[]
): WidgetLayoutItem[] {
  return normalizeAndMigrateWidgets(saved);
}

export function normalizeTimersMap(
  parsed: Partial<StudioPersistedState>,
  widgets: WidgetLayoutItem[],
  mergedSettings: StudioPersistedState["timerSettings"],
  mergedRuntime: StudioPersistedState["runtime"]
): Record<string, TimerInstanceConfig> {
  const result: Record<string, TimerInstanceConfig> = {};
  const rawTimers = parsed.timers && typeof parsed.timers === "object" ? parsed.timers : {};

  for (const w of widgets) {
    if (w.kind !== "timer") continue;
    const candidate = rawTimers[w.id] as Partial<TimerInstanceConfig> | undefined;
    if (candidate && candidate.settings && candidate.runtime) {
      result[w.id] = {
        id: w.id,
        settings: { ...INITIAL_STUDIO_STATE.timerSettings, ...candidate.settings },
        subject:
          typeof candidate.subject === "string"
            ? candidate.subject
            : w.id === "timer"
            ? parsed.science?.currentSubject || INITIAL_STUDIO_STATE.science.currentSubject
            : w.title,
        countsTowardStudy:
          typeof candidate.countsTowardStudy === "boolean"
            ? candidate.countsTowardStudy
            : true,
        runtime: { ...INITIAL_STUDIO_STATE.runtime, ...candidate.runtime },
      };
    } else if (w.id === "timer") {
      result[w.id] = {
        id: "timer",
        settings: mergedSettings,
        subject:
          parsed.science?.currentSubject || INITIAL_STUDIO_STATE.science.currentSubject,
        countsTowardStudy: true,
        runtime: mergedRuntime,
      };
    } else {
      result[w.id] = {
        id: w.id,
        settings: { ...INITIAL_STUDIO_STATE.timerSettings },
        subject: w.title,
        countsTowardStudy: true,
        runtime: { ...INITIAL_STUDIO_STATE.runtime },
      };
    }
  }
  if (!result.timer && widgets.some((w) => w.kind === "timer")) {
    const firstTimer = widgets.find((w) => w.kind === "timer")!;
    if (!result[firstTimer.id]) {
      result[firstTimer.id] = {
        id: firstTimer.id,
        settings: mergedSettings,
        subject:
          parsed.science?.currentSubject || INITIAL_STUDIO_STATE.science.currentSubject,
        countsTowardStudy: true,
        runtime: mergedRuntime,
      };
    }
  }
  return result;
}

export function safeParseState(raw: string | null): StudioPersistedState {
  if (!raw) return INITIAL_STUDIO_STATE;
  try {
    const parsed = JSON.parse(raw) as Partial<StudioPersistedState>;
    const validTheme =
      parsed.themeId && parsed.themeId in STUDIO_THEMES
        ? parsed.themeId
        : INITIAL_STUDIO_STATE.themeId;
    const validFont =
      parsed.fontChoice && parsed.fontChoice in FONT_CHOICES
        ? parsed.fontChoice
        : INITIAL_STUDIO_STATE.fontChoice;
    const validCompanionIds = new Set(COMPANION_ROSTER.map((c) => c.id));
    const validCompanion =
      parsed.companionId && validCompanionIds.has(parsed.companionId)
        ? parsed.companionId
        : INITIAL_STUDIO_STATE.companionId;
    const validActiveCompanions = (
      Array.isArray(parsed.activeCompanions)
        ? parsed.activeCompanions.filter((id): id is CompanionId =>
            validCompanionIds.has(id)
          )
        : INITIAL_STUDIO_STATE.activeCompanions
    ).filter((id) => id !== validCompanion);
    const validSceneIds = new Set(BUILTIN_SCENES.map((s) => s.id));
    const mergedBg = {
      ...INITIAL_STUDIO_STATE.background,
      ...parsed.background,
    };
    if (!validSceneIds.has(mergedBg.sceneId)) {
      mergedBg.sceneId = INITIAL_STUDIO_STATE.background.sceneId;
    }

    const mergedTimerSettings = {
      ...INITIAL_STUDIO_STATE.timerSettings,
      ...parsed.timerSettings,
    };
    const mergedRuntime = {
      ...INITIAL_STUDIO_STATE.runtime,
      ...parsed.runtime,
    };
    const migratedWidgets =
      Array.isArray(parsed.widgets) && parsed.widgets.length > 0
        ? normalizeAndMigrateWidgets(parsed.widgets)
        : INITIAL_STUDIO_STATE.widgets;

    const mergedTimers = normalizeTimersMap(
      parsed,
      migratedWidgets,
      mergedTimerSettings,
      mergedRuntime
    );

    const parsedLayoutVersion =
      typeof parsed.layoutVersion === "number" ? parsed.layoutVersion : 1;
    const { showReelsGuide: _legacyReels, ...sanitizedParsed } = parsed as Partial<StudioPersistedState> & {
      showReelsGuide?: unknown;
    };
    void _legacyReels;

    return {
      ...INITIAL_STUDIO_STATE,
      ...sanitizedParsed,
      layoutVersion: 2,
      themeId: validTheme,
      fontChoice: validFont,
      companionId: validCompanion,
      activeCompanions: validActiveCompanions,
      followCursor:
        typeof parsed.followCursor === "boolean"
          ? parsed.followCursor
          : INITIAL_STUDIO_STATE.followCursor,
      showCompanionBiomes:
        typeof parsed.showCompanionBiomes === "boolean"
          ? parsed.showCompanionBiomes
          : INITIAL_STUDIO_STATE.showCompanionBiomes,
      allowWidgetNudging:
        typeof parsed.allowWidgetNudging === "boolean"
          ? parsed.allowWidgetNudging
          : INITIAL_STUDIO_STATE.allowWidgetNudging,
      companionDialogueOpacity:
        typeof parsed.companionDialogueOpacity === "number" &&
        Number.isFinite(parsed.companionDialogueOpacity)
          ? Math.max(0, Math.min(1, parsed.companionDialogueOpacity))
          : INITIAL_STUDIO_STATE.companionDialogueOpacity,
      timerSettings: mergedTimerSettings,
      timers: mergedTimers,
      background: mergedBg,
      sound: {
        ...INITIAL_STUDIO_STATE.sound,
        ...parsed.sound,
        channels: {
          ...INITIAL_STUDIO_STATE.sound.channels,
          ...parsed.sound?.channels,
        },
      },
      science: {
        ...INITIAL_STUDIO_STATE.science,
        ...parsed.science,
      },
      runtime: mergedRuntime,
      clockConfigs:
        Array.isArray(parsed.clockConfigs) && parsed.clockConfigs.length > 0
          ? parsed.clockConfigs
          : INITIAL_STUDIO_STATE.clockConfigs,
      batterySettings: {
        ...INITIAL_STUDIO_STATE.batterySettings,
        ...parsed.batterySettings,
      },
      widgets: migratedWidgets,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : INITIAL_STUDIO_STATE.tasks,
      quotes:
        Array.isArray(parsed.quotes) && parsed.quotes.length > 0
          ? parsed.quotes
          : INITIAL_STUDIO_STATE.quotes,
      notesByWidget:
        parsed.notesByWidget && typeof parsed.notesByWidget === "object"
          ? parsed.notesByWidget
          : {},
      quotesByWidget:
        parsed.quotesByWidget && typeof parsed.quotesByWidget === "object"
          ? parsed.quotesByWidget
          : {},
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      dailyArchive:
        parsed.dailyArchive && typeof parsed.dailyArchive === "object"
          ? parsed.dailyArchive
          : {},
      snapToGrid:
        parsedLayoutVersion >= 2 && typeof parsed.snapToGrid === "boolean"
          ? parsed.snapToGrid
          : true,
      hydration: mergeHydrationStates(DEFAULT_HYDRATION_STATE, parsed.hydration),
    };
  } catch {
    return INITIAL_STUDIO_STATE;
  }
}

export type DailyArchiveMap = Record<string, { seconds: number; sessions: number }>;

/** Merge study session logs from two devices by unique `id`, keeping richer recall notes. */
export function mergeStudyLogsById(
  remoteLogs: StudySessionLog[],
  localLogs: StudySessionLog[]
): StudySessionLog[] {
  const byId = new Map<string, StudySessionLog>();
  for (const log of remoteLogs) {
    if (log && typeof log.id === "string") byId.set(log.id, log);
  }
  for (const log of localLogs) {
    if (!log || typeof log.id !== "string") continue;
    const prev = byId.get(log.id);
    if (!prev) {
      byId.set(log.id, log);
    } else {
      byId.set(log.id, {
        ...prev,
        ...log,
        durationSeconds: Math.max(prev.durationSeconds || 0, log.durationSeconds || 0),
        recallNote: log.recallNote || prev.recallNote,
        zeigarnikHook: log.zeigarnikHook || prev.zeigarnikHook,
      });
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => (a.endedAt || a.startedAt || 0) - (b.endedAt || b.startedAt || 0)
  );
}

/** Merge task lists by `id` cleanly across devices without losing completed pomos or subtasks. */
export function mergeTasksById(
  remoteTasks: TaskItem[],
  localTasks: TaskItem[]
): TaskItem[] {
  const byId = new Map<string, TaskItem>();
  for (const t of remoteTasks) {
    if (t && typeof t.id === "string") byId.set(t.id, t);
  }
  for (const t of localTasks) {
    if (!t || typeof t.id !== "string") continue;
    const prev = byId.get(t.id);
    if (!prev) {
      byId.set(t.id, t);
    } else {
      byId.set(t.id, {
        ...prev,
        completed: prev.completed || t.completed,
        completedPomos: Math.max(prev.completedPomos || 0, t.completedPomos || 0),
        estimatedPomos: Math.max(prev.estimatedPomos || 0, t.estimatedPomos || 0),
      });
    }
  }
  return Array.from(byId.values()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

export function mergeDailyArchive(
  a?: DailyArchiveMap,
  b?: DailyArchiveMap
): DailyArchiveMap {
  const merged: DailyArchiveMap = { ...(a ?? {}) };
  if (!b) return merged;
  for (const [day, entry] of Object.entries(b)) {
    if (!entry) continue;
    const prev = merged[day];
    if (!prev) {
      merged[day] = { ...entry };
    } else {
      merged[day] = {
        seconds: Math.max(prev.seconds || 0, entry.seconds || 0),
        sessions: Math.max(prev.sessions || 0, entry.sessions || 0),
      };
    }
  }
  return merged;
}

/**
 * Fold oldest logs beyond `keepRecentCount` into compact daily rollups (`YYYY-MM-DD`)
 * so study totals and heatmap history are preserved even under cloud document byte caps.
 */
export function foldExcessLogsIntoArchive(
  logs: StudySessionLog[],
  existingArchive: DailyArchiveMap | undefined,
  keepRecentCount: number
): { logs: StudySessionLog[]; dailyArchive: DailyArchiveMap } {
  if (logs.length <= keepRecentCount) {
    return { logs, dailyArchive: { ...(existingArchive ?? {}) } };
  }
  const splitIdx = logs.length - keepRecentCount;
  const archivedPart = logs.slice(0, splitIdx);
  const keptPart = logs.slice(splitIdx);
  const nextArchive: DailyArchiveMap = { ...(existingArchive ?? {}) };
  for (const item of archivedPart) {
    if (!item?.dateKey) continue;
    const prev = nextArchive[item.dateKey] ?? { seconds: 0, sessions: 0 };
    nextArchive[item.dateKey] = {
      seconds: prev.seconds + (item.durationSeconds || 0),
      sessions: prev.sessions + 1,
    };
  }
  return { logs: keptPart, dailyArchive: nextArchive };
}

export function mergeWidgetsById(
  remoteWidgets: WidgetLayoutItem[],
  localWidgets: WidgetLayoutItem[]
): WidgetLayoutItem[] {
  const byId = new Map<string, WidgetLayoutItem>();
  for (const w of remoteWidgets) {
    if (w && typeof w.id === "string") byId.set(w.id, w);
  }
  for (const w of localWidgets) {
    if (w && typeof w.id === "string") byId.set(w.id, w);
  }
  return normalizeAndMigrateWidgets(Array.from(byId.values()));
}

/** Merge remote and local workspaces without blindly clobbering multi-device logs or tasks. */
export function mergeStudioStates(
  baseRemote: StudioPersistedState,
  overlayLocal: StudioPersistedState
): StudioPersistedState {
  const mergedLogs = mergeStudyLogsById(baseRemote.logs, overlayLocal.logs);
  const mergedTasks = mergeTasksById(baseRemote.tasks, overlayLocal.tasks);
  const mergedArchive = mergeDailyArchive(
    baseRemote.dailyArchive,
    overlayLocal.dailyArchive
  );
  const mergedQuotes = Array.from(
    new Set([...(baseRemote.quotes ?? []), ...(overlayLocal.quotes ?? [])])
  ).slice(0, 60);
  const mergedWidgets = mergeWidgetsById(
    baseRemote.widgets ?? [],
    overlayLocal.widgets ?? []
  );

  return {
    ...baseRemote,
    ...overlayLocal,
    layoutVersion: 2,
    widgets: mergedWidgets,
    timers: { ...(baseRemote.timers ?? {}), ...(overlayLocal.timers ?? {}) },
    notesByWidget: {
      ...(baseRemote.notesByWidget ?? {}),
      ...(overlayLocal.notesByWidget ?? {}),
    },
    quotesByWidget: {
      ...(baseRemote.quotesByWidget ?? {}),
      ...(overlayLocal.quotesByWidget ?? {}),
    },
    quotes: mergedQuotes.length > 0 ? mergedQuotes : baseRemote.quotes,
    tasks: mergedTasks,
    logs: mergedLogs,
    dailyArchive: mergedArchive,
    hydration: mergeHydrationStates(baseRemote.hydration, overlayLocal.hydration),
  };
}
