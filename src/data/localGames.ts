import type { LocalGameConfig } from '../types/classroom'

/**
 * Configurable list of standalone local HTML math games stored under `public/games/`.
 * Drop any `.html` file into `public/games/` and add an entry here (or register it inside the Games drawer UI).
 */
export const DEFAULT_LOCAL_GAMES: LocalGameConfig[] = [
  {
    id: 'slope-sprint',
    title: 'מרוץ השיפוע (Slope Sprint)',
    description: 'משחק זריז לזיהוי שיפוע ישר מתוך זוג נקודות — דוגמה למשחק HTML מקומי מתיקיית public/games/.',
    path: '/games/slope-sprint.html',
    durationLabel: '2 דק׳',
  },
]
