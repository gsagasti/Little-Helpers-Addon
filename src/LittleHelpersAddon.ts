import {
  system,
  world,
  type Entity,
  type Player,
  type PlayerInteractWithEntityBeforeEvent,
} from "@minecraft/server";
import { Config } from "./config.js";
import { BuffService } from "./core/BuffService.js";
import { HelperRegistry } from "./core/HelperRegistry.js";
import { ShoulderService } from "./core/ShoulderService.js";
import { SneakWatcher } from "./core/SneakWatcher.js";
import { Froggy } from "./helpers/Froggy.js";

/** Wires the game events and timers to the services. One instance per world. */
export class LittleHelpersAddon {
  private readonly registry = new HelperRegistry().register(new Froggy());
  private readonly shoulders = new ShoulderService(this.registry);
  private readonly buffs = new BuffService(this.shoulders);
  private readonly sneak = new SneakWatcher(Config.SNEAK_HOLD_TICKS, (p) => this.onSneakHeld(p));

  start(): void {
    world.beforeEvents.playerInteractWithEntity.subscribe((ev) => this.onInteract(ev));
    world.afterEvents.entityLoad.subscribe(({ entity }) => this.onEntityLoad(entity));
    system.runInterval(() => this.onSneakSample(), Config.SNEAK_SAMPLE_TICKS);
    system.runInterval(() => this.onRefresh(), Config.REFRESH_INTERVAL_TICKS);
  }

  /** Sneak + click on an owned helper mounts it; a plain click un-equips it (the entity JSON toggles sit). */
  private onInteract(ev: PlayerInteractWithEntityBeforeEvent): void {
    const { player, target } = ev;
    const helper = this.shoulders.wrap(target);
    if (!helper || !helper.isOwnedBy(player)) return;

    if (!player.isSneaking) {
      system.run(() => {
        if (helper.isValid) helper.unequip();
      });
      return;
    }

    ev.cancel = true;
    system.run(() => {
      if (!player.isValid || !helper.isValid) return;
      if (this.shoulders.mount(player, helper) === "full") this.notify(player, "sag.helpers.full");
    });
  }

  private onSneakHeld(player: Player): void {
    if (this.shoulders.dismountAll(player) > 0) this.notify(player, "sag.helpers.dropped");
  }

  private onSneakSample(): void {
    for (const player of world.getAllPlayers()) {
      this.sneak.tick(player, Config.SNEAK_SAMPLE_TICKS);
    }
  }

  private onRefresh(): void {
    for (const player of world.getAllPlayers()) {
      this.buffs.refresh(player);
      this.shoulders.remountStrays(player);
    }
  }

  /** A helper loaded with a stale shoulder family (not equipped) gets it removed. */
  private onEntityLoad(entity: Entity): void {
    const helper = this.shoulders.wrap(entity);
    if (helper && !helper.isEquipped) helper.unequip();
  }

  private notify(player: Player, translationKey: string): void {
    player.onScreenDisplay.setActionBar({ translate: translationKey });
  }
}
