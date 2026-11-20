// Ticks: 20 = 1 second
export const Config = {
  MAX_ON_SHOULDERS: 2,
  EFFECT_DURATION_TICKS: 400, // over 10 s, or night vision flickers as it would be about to expire
  REFRESH_INTERVAL_TICKS: 20,
  SNEAK_SAMPLE_TICKS: 5,
  SNEAK_HOLD_TICKS: 30,
  REMOUNT_DISTANCE: 2.5,
  RELEASE_DISTANCE: 6,
  GROW_TICKS: 1200, // DEBUG: 1 min. The real value is 24000 (20 min)
  APPLE_GROWTH_SHARE: 0.1, // a golden apple skips this share of the time still left
  GROWTH_TICK_INTERVAL: 20,
  INCUBATION_TICKS: 600, // DEBUG: 30 s. The real value is 6000 (5 min)
  FIRST_CRACK_AT: 0.4, // shares of the incubation after which the shell shows light, then deep cracks
  DEEP_CRACK_AT: 0.7,
  HATCH_TICKS: 40,
  EGG_TICK_INTERVAL: 20,
} as const;
