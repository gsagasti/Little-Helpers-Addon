/**
 * Keeps the owner's buffs refreshed while helpers ride on the shoulders.
 * Buffs are given with a long duration so they linger a few seconds after a
 * helper hops off, which covers the fall that knocked it off.
 */
export class BuffService {
  static EFFECT_DURATION_TICKS = 200; // 10 s

  /** @param {import("./ShoulderService.js").ShoulderService} shoulders */
  constructor(shoulders) {
    this.shoulders = shoulders;
  }

  /** @param {import("@minecraft/server").Player} player */
  refresh(player) {
    for (const helper of this.shoulders.ridersOf(player)) {
      helper.type.applyBuffs(player, BuffService.EFFECT_DURATION_TICKS);
    }
  }
}
