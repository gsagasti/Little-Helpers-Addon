/**
 * Detects "sneak held for a while" per player and fires a callback once per
 * hold. Call `tick(player, elapsedTicks)` on a fixed interval.
 */
export class SneakWatcher {
  /**
   * @param {number} holdTicks
   * @param {(player: import("@minecraft/server").Player) => void} onHeld
   */
  constructor(holdTicks, onHeld) {
    this.holdTicks = holdTicks;
    this.onHeld = onHeld;
    /** @type {Map<string, number>} */
    this.sneakingFor = new Map();
  }

  tick(player, elapsedTicks) {
    const before = this.sneakingFor.get(player.id) ?? 0;
    const now = player.isSneaking ? before + elapsedTicks : 0;
    this.sneakingFor.set(player.id, now);
    if (before < this.holdTicks && now >= this.holdTicks) this.onHeld(player);
  }
}
