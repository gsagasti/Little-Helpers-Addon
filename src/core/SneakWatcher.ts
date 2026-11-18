import type { Player } from "@minecraft/server";

/**
 * Detects "sneak held for a while" per player and fires a callback once per
 * hold. Call `tick(player, elapsedTicks)` on a fixed interval.
 */
export class SneakWatcher {
  private readonly sneakingFor = new Map<string, number>();

  constructor(
    private readonly holdTicks: number,
    private readonly onHeld: (player: Player) => void,
  ) {}

  tick(player: Player, elapsedTicks: number): void {
    const before = this.sneakingFor.get(player.id) ?? 0;
    const now = player.isSneaking ? before + elapsedTicks : 0;
    this.sneakingFor.set(player.id, now);
    if (before < this.holdTicks && now >= this.holdTicks) this.onHeld(player);
  }
}
