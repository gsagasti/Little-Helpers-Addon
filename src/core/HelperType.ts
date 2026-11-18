import type { Player } from "@minecraft/server";

/** A buff a helper gives its owner. `amplifier` 0 is level I. */
export interface HelperEffect {
  readonly id: string;
  readonly amplifier: number;
}

/**
 * Describes one kind of helper: which entity it is and which buffs it gives
 * its owner while riding on the owner's shoulder. Concrete helpers extend it.
 */
export abstract class HelperType {
  protected constructor(
    public readonly entityId: string,
    private readonly effects: readonly HelperEffect[],
  ) {}

  /** Applies this helper's buffs to the player for `durationTicks`. */
  applyBuffs(player: Player, durationTicks: number): void {
    for (const fx of this.effects) {
      player.addEffect(fx.id, durationTicks, {
        amplifier: fx.amplifier,
        showParticles: false,
      });
    }
  }
}
