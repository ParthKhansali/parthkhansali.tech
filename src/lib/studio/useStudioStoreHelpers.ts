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
  WidgetLayoutItem,
} from "@/types/studio";

export const STUDIO_STORAGE_KEY = "parth_study_studio_v6";

export function studioStorageKeyForUser(uid?: string | null): string {
  return uid ? `${STUDIO_STORAGE_KEY}_uid_${uid}` : STUDIO_STORAGE_KEY;
}

export function mergeMissingDefaultWidgets(
  saved: WidgetLayoutItem[]
): WidgetLayoutItem[] {
  const existingIds = new Set(saved.map((w) => w.id));
  const missing = DEFAULT_WIDGETS.filter((w) => !existingIds.has(w.id));
  return [...saved, ...missing];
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

    return {
      ...INITIAL_STUDIO_STATE,
      ...parsed,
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
      timerSettings: {
        ...INITIAL_STUDIO_STATE.timerSettings,
        ...parsed.timerSettings,
      },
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
      runtime: {
        ...INITIAL_STUDIO_STATE.runtime,
        ...parsed.runtime,
      },
      clockConfigs:
        Array.isArray(parsed.clockConfigs) && parsed.clockConfigs.length > 0
          ? parsed.clockConfigs
          : INITIAL_STUDIO_STATE.clockConfigs,
      batterySettings: {
        ...INITIAL_STUDIO_STATE.batterySettings,
        ...parsed.batterySettings,
      },
      widgets:
        Array.isArray(parsed.widgets) && parsed.widgets.length > 0
          ? mergeMissingDefaultWidgets(parsed.widgets)
          : INITIAL_STUDIO_STATE.widgets,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : INITIAL_STUDIO_STATE.tasks,
      quotes:
        Array.isArray(parsed.quotes) && parsed.quotes.length > 0
          ? parsed.quotes
          : INITIAL_STUDIO_STATE.quotes,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    };
  } catch {
    return INITIAL_STUDIO_STATE;
  }
}
