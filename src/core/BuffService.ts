import type { Player } from "@minecraft/server";
import { Config } from "../config.js";
import type { ShoulderService } from "./ShoulderService.js";

/**
 * Keeps the owner's buffs refreshed while helpers ride on the shoulders.
 * Buffs are given with a long duration so they linger a few seconds after a
 * helper hops off, which covers the fall that knocked it off.
 */
export class BuffService {
  constructor(private readonly shoulders: ShoulderService) {}

  refresh(player: Player): void {
    for (const helper of this.shoulders.ridersOf(player)) {
      helper.type.applyBuffs(player, Config.EFFECT_DURATION_TICKS);
    }
  }
}
