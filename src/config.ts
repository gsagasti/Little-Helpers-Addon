/**
 * Tunable numbers for the whole addon, in one place.
 * Ticks: 20 ticks = 1 second.
 */
export const Config = {
  /** How many helpers fit on a player's shoulders (the player entity has 2 seats). */
  MAX_ON_SHOULDERS: 2,

  /** Buff duration given on every refresh. Long on purpose so it lingers after a fall knocks the helper off. */
  EFFECT_DURATION_TICKS: 200,

  /** How often buffs are refreshed and stray helpers re-mounted. */
  REFRESH_INTERVAL_TICKS: 20,

  /** How often sneaking is sampled. */
  SNEAK_SAMPLE_TICKS: 5,

  /** Hold sneak this long to drop every helper from the shoulders. */
  SNEAK_HOLD_TICKS: 30,

  /** An equipped helper that fell off gets re-seated when this close to its owner. */
  REMOUNT_DISTANCE: 2.5,

  /** When dropping helpers, equipped ones within this distance are released too. */
  RELEASE_DISTANCE: 6,
} as const;
