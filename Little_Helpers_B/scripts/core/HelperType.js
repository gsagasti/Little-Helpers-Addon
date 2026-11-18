import { EffectTypes } from "@minecraft/server";

/**
 * Describes one kind of helper: which entity it is and which buffs it gives
 * its owner while riding on the owner's shoulder.
 */
export class HelperType {
  /**
   * @param {string} entityId  entity identifier, e.g. "sag:froggy"
   * @param {{ id: string, amplifier: number }[]} effects
   */
  constructor(entityId, effects) {
    this.entityId = entityId;
    this.effects = effects;
  }

  /**
   * Applies this helper's buffs to the player for `durationTicks`.
   * @param {import("@minecraft/server").Player} player
   * @param {number} durationTicks
   */
  applyBuffs(player, durationTicks) {
    for (const fx of this.effects) {
      player.addEffect(EffectTypes.get(fx.id), durationTicks, {
        amplifier: fx.amplifier,
        showParticles: false,
      });
    }
  }
}
