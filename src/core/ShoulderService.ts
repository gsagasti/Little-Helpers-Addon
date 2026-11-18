import { system, type Entity, type Player } from "@minecraft/server";
import { Config } from "../config.js";
import { Helper } from "./Helper.js";
import type { HelperRegistry } from "./HelperRegistry.js";

export type MountResult = "mounted" | "full" | "already_riding";

/**
 * Everything about helpers sitting on a player's shoulders: finding them,
 * mounting, dismounting and putting equipped helpers back after the game
 * knocked them off (falls, water).
 */
export class ShoulderService {
  constructor(private readonly registry: HelperRegistry) {}

  /** Wraps a raw entity as a Helper, or undefined if it is not a helper. */
  wrap(entity: Entity | undefined): Helper | undefined {
    const type = this.registry.typeOf(entity);
    return type && entity ? new Helper(entity, type) : undefined;
  }

  /** Helpers currently riding on the player. */
  ridersOf(player: Player): Helper[] {
    const rideable = player.getComponent("minecraft:rideable");
    if (!rideable) return [];
    return rideable
      .getRiders()
      .map((e) => this.wrap(e))
      .filter((h): h is Helper => h !== undefined);
  }

  /**
   * Puts a helper on the player's shoulder. The shoulder family is applied by
   * an entity event, so the actual seating happens one tick later.
   */
  mount(player: Player, helper: Helper): MountResult {
    if (helper.isRiding) return "already_riding";
    if (!this.hasFreeSeat(player)) return "full";

    helper.equip();
    system.runTimeout(() => {
      if (!player.isValid || !helper.isValid) return;
      if (!this.seat(player, helper)) helper.unequip();
    }, 1);
    return "mounted";
  }

  /**
   * Takes every helper off the player's shoulders, and releases equipped
   * helpers nearby that the game already knocked off, so the re-mount loop
   * does not put them straight back. Returns how many were released.
   */
  dismountAll(player: Player): number {
    const rideable = player.getComponent("minecraft:rideable");
    if (!rideable) return 0;
    let count = 0;
    for (const helper of this.ridersOf(player)) {
      helper.unequip();
      rideable.ejectRider(helper.entity);
      count++;
    }
    for (const helper of this.equippedNearby(player, Config.RELEASE_DISTANCE)) {
      helper.unequip();
      count++;
    }
    return count;
  }

  /** Re-seats equipped helpers that fell off and caught up with the owner. */
  remountStrays(player: Player): void {
    for (const helper of this.equippedNearby(player, Config.REMOUNT_DISTANCE)) {
      if (!this.hasFreeSeat(player)) return;
      this.seat(player, helper);
    }
  }

  private hasFreeSeat(player: Player): boolean {
    return this.ridersOf(player).length < Config.MAX_ON_SHOULDERS;
  }

  /** Equipped, owned, not-riding helpers within `distance` of the player. */
  private equippedNearby(player: Player, distance: number): Helper[] {
    return player.dimension
      .getEntities({ families: ["helper"], location: player.location, maxDistance: distance })
      .map((e) => this.wrap(e))
      .filter(
        (h): h is Helper => h !== undefined && h.isEquipped && h.isOwnedBy(player) && !h.isRiding,
      );
  }

  private seat(player: Player, helper: Helper): boolean {
    const rideable = player.getComponent("minecraft:rideable");
    return rideable !== undefined && rideable.addRider(helper.entity);
  }
}
