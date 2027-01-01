export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore quota or storage restriction errors silently in local-only mode
  }
}

export const STORAGE_KEYS = {
  CALIBRATION_PRESETS: 'classroom_calibration_presets_v1',
  ACTIVE_PRESET_ID: 'classroom_active_preset_id_v1',
  ACTIVE_MARGINS: 'classroom_active_margins_v1',
  LESSONS: 'classroom_lessons_v1',
  ACTIVE_LESSON_ID: 'classroom_active_lesson_id_v1',
  SPLIT_RATIO: 'classroom_split_ratio_v1',
  SPLIT_BLACK_SIDE: 'classroom_split_black_side_v1',
  TEXT_SCALE: 'classroom_text_scale_v1',
  BELL_TIME: 'classroom_bell_time_v1',
  INTERMEDIATE_RESULTS: 'classroom_intermediate_results_v1',
  CLASS_POINTS: 'classroom_class_points_v1',
  ACTIVE_CLASS_NAME: 'classroom_active_class_name_v1',
  LOCAL_GAMES: 'classroom_local_games_v1',
  LESSON_TEMPLATES: 'classroom_lesson_templates_v1',
  UI_DENSITY: 'classroom_ui_density_v1',
} as const
