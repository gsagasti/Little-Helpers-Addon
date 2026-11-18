// Ticks: 20 = 1 second
export const Config = {
  MAX_ON_SHOULDERS: 2,
  EFFECT_DURATION_TICKS: 400, // over 10 s, or night vision flickers as it would be about to expire
  REFRESH_INTERVAL_TICKS: 20,
  SNEAK_SAMPLE_TICKS: 5,
  SNEAK_HOLD_TICKS: 30,
  REMOUNT_DISTANCE: 2.5,
  RELEASE_DISTANCE: 6,
  FOXY_LOOT_CHANCE: 0.35,
} as const;
