import { system, world, type Entity, type Player, type PlayerInteractWithEntityBeforeEvent } from "@minecraft/server";
import { Config } from "./config.js";
import { Helper, type HelperType } from "./helpers.js";

export class LittleHelpersAddon {
  private readonly sneakTicks = new Map<string, number>();

  start(): void {
    world.beforeEvents.playerInteractWithEntity.subscribe((event) => this.onInteract(event));
    world.afterEvents.entityLoad.subscribe(({ entity }) => this.onEntityLoad(entity));
    world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => this.onEntityDie(deadEntity, damageSource.damagingEntity));
    system.runInterval(() => this.sampleSneak(), Config.SNEAK_SAMPLE_TICKS);
    system.runInterval(() => this.refresh(), Config.REFRESH_INTERVAL_TICKS);
  }

  // Sneak + click mounts the helper. A plain click is left to the entity JSON (sit / stand).
  private onInteract(event: PlayerInteractWithEntityBeforeEvent): void {
    const { player } = event;
    const helper = Helper.from(event.target);
    if (!helper || !helper.isOwnedBy(player)) return;

    if (!player.isSneaking) {
      system.run(() => helper.isValid && helper.unequip());
      return;
    }

    event.cancel = true;
    system.run(() => {
      if (!player.isValid || !helper.isValid) return;
      if (!this.mount(player, helper)) player.onScreenDisplay.setActionBar({ translate: "sag.helpers.full" });
    });
  }

  // A helper that still carries the shoulder family but is not equipped (e.g. after a reload) gets it removed
  private onEntityLoad(entity: Entity): void {
    const helper = Helper.from(entity);
    if (helper && !helper.isEquipped) helper.unequip();
  }

  private onEntityDie(victim: Entity, killer: Entity | undefined): void {
    // the owner dying drops the helpers for good; they still follow on foot after respawn
    const dead = world.getAllPlayers().find((p) => p.id === victim.id);
    if (dead) {
      this.dismountAll(dead);
      return;
    }
    const owner = killer && world.getAllPlayers().find((p) => p.id === killer.id);
    if (!owner || Helper.from(victim)) return;
    for (const helper of this.ridersOf(owner)) helper.type.onOwnerKill(owner, victim);
  }

  private sampleSneak(): void {
    for (const player of world.getAllPlayers()) {
      const before = this.sneakTicks.get(player.id) ?? 0;
      const now = player.isSneaking ? before + Config.SNEAK_SAMPLE_TICKS : 0;
      this.sneakTicks.set(player.id, now);
      if (before < Config.SNEAK_HOLD_TICKS && now >= Config.SNEAK_HOLD_TICKS) this.dismountAll(player);
    }
  }

  private refresh(): void {
    for (const player of world.getAllPlayers()) {
      const stacks = new Map<HelperType, number>();
      for (const helper of this.ridersOf(player)) stacks.set(helper.type, (stacks.get(helper.type) ?? 0) + 1);
      for (const [type, count] of stacks) type.applyBuffs(player, Config.EFFECT_DURATION_TICKS, count);
      this.remountStrays(player);
    }
  }

  private ridersOf(player: Player): Helper[] {
    const riders = player.getComponent("minecraft:rideable")?.getRiders() ?? [];
    return riders.map(Helper.from).filter((h): h is Helper => h !== undefined);
  }

  private mount(player: Player, helper: Helper): boolean {
    if (helper.isRiding) return true;
    if (this.ridersOf(player).length >= Config.MAX_ON_SHOULDERS) return false;

    helper.equip();
    // the family from sag:equip is applied on the next tick, addRider fails before that
    system.runTimeout(() => {
      if (!player.isValid || !helper.isValid) return;
      if (player.getComponent("minecraft:rideable")?.addRider(helper.entity)) {
        player.onScreenDisplay.setActionBar({
          translate: "sag.helpers.mounted",
          with: { rawtext: [{ translate: `entity.${helper.entity.typeId}.name` }] },
        });
      } else {
        helper.unequip();
      }
    }, 1);
    return true;
  }

  private dismountAll(player: Player): void {
    const rideable = player.getComponent("minecraft:rideable");
    if (!rideable) return;
    let count = 0;
    for (const helper of this.ridersOf(player)) {
      helper.unequip();
      rideable.ejectRider(helper.entity);
      count++;
    }
    // helpers the game already knocked off must be released too, or remountStrays puts them back
    for (const helper of this.equippedNearby(player, Config.RELEASE_DISTANCE)) {
      helper.unequip();
      count++;
    }
    if (count > 0) player.onScreenDisplay.setActionBar({ translate: "sag.helpers.dropped" });
  }

  // The game knocks shoulder riders off on falls and in water; equipped ones get re-seated when they catch up
  private remountStrays(player: Player): void {
    for (const helper of this.equippedNearby(player, Config.REMOUNT_DISTANCE)) {
      if (this.ridersOf(player).length >= Config.MAX_ON_SHOULDERS) return;
      player.getComponent("minecraft:rideable")?.addRider(helper.entity);
    }
  }

  private equippedNearby(player: Player, distance: number): Helper[] {
    return player.dimension
      .getEntities({ families: ["helper"], location: player.location, maxDistance: distance })
      .map(Helper.from)
      .filter((h): h is Helper => h !== undefined && h.isEquipped && h.isOwnedBy(player) && !h.isRiding);
  }
}
