import { system } from "@minecraft/server";
import { Helper } from "./Helper.js";

/**
 * Everything about helpers sitting on a player's shoulders: finding them,
 * mounting, dismounting and putting equipped helpers back after the game
 * knocked them off (falls, water).
 */
export class ShoulderService {
  static MAX_ON_SHOULDERS = 2;
  static REMOUNT_DISTANCE = 2.5;
  static RELEASE_DISTANCE = 6;

  /** @param {import("./HelperRegistry.js").HelperRegistry} registry */
  constructor(registry) {
    this.registry = registry;
  }

  /** Helpers currently riding on the player. */
  ridersOf(player) {
    const rideable = player.getComponent("minecraft:rideable");
    if (!rideable) return [];
    return rideable
      .getRiders()
      .map((e) => this.wrap(e))
      .filter((h) => h !== undefined);
  }

  hasFreeSeat(player) {
    return this.ridersOf(player).length < ShoulderService.MAX_ON_SHOULDERS;
  }

  /**
   * Puts a helper on the player's shoulder. The shoulder family is applied by
   * an entity event, so the actual seating happens one tick later.
   * @returns {"mounted" | "full" | "already_riding"}
   */
  mount(player, helper) {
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
   * does not put them straight back.
   * @returns {number} how many helpers were released
   */
  dismountAll(player) {
    const rideable = player.getComponent("minecraft:rideable");
    if (!rideable) return 0;
    let count = 0;
    for (const helper of this.ridersOf(player)) {
      helper.unequip();
      rideable.ejectRider(helper.entity);
      count++;
    }
    for (const helper of this.equippedNearby(player, ShoulderService.RELEASE_DISTANCE)) {
      helper.unequip();
      count++;
    }
    return count;
  }

  /** Re-seats equipped helpers that fell off and caught up with the owner. */
  remountStrays(player) {
    for (const helper of this.equippedNearby(player, ShoulderService.REMOUNT_DISTANCE)) {
      if (!this.hasFreeSeat(player)) return;
      this.seat(player, helper);
    }
  }

  /** Equipped, owned, not-riding helpers within `distance` of the player. */
  equippedNearby(player, distance) {
    return player.dimension
      .getEntities({ families: ["helper"], location: player.location, maxDistance: distance })
      .map((e) => this.wrap(e))
      .filter((h) => h && h.isEquipped && h.isOwnedBy(player) && !h.isRiding);
  }

  /** @returns {Helper | undefined} */
  wrap(entity) {
    const type = this.registry.typeOf(entity);
    return type ? new Helper(entity, type) : undefined;
  }

  seat(player, helper) {
    const rideable = player.getComponent("minecraft:rideable");
    return !!rideable && rideable.addRider(helper.entity);
  }
}
