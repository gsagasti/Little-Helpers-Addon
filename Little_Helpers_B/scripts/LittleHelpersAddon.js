import { world, system } from "@minecraft/server";
import { HelperRegistry } from "./core/HelperRegistry.js";
import { ShoulderService } from "./core/ShoulderService.js";
import { BuffService } from "./core/BuffService.js";
import { SneakWatcher } from "./core/SneakWatcher.js";
import { Froggy } from "./helpers/Froggy.js";

/**
 * Wires the game events and timers to the services. One instance per world.
 */
export class LittleHelpersAddon {
  static TICK_INTERVAL = 5;        // sneak sampling
  static REFRESH_INTERVAL = 20;    // buffs + re-mount (1 s)
  static SNEAK_HOLD_TICKS = 30;    // 1.5 s

  constructor() {
    this.registry = new HelperRegistry().register(new Froggy());
    this.shoulders = new ShoulderService(this.registry);
    this.buffs = new BuffService(this.shoulders);
    this.sneak = new SneakWatcher(LittleHelpersAddon.SNEAK_HOLD_TICKS, (p) => this.onSneakHeld(p));
  }

  start() {
    world.beforeEvents.playerInteractWithEntity.subscribe((ev) => this.onInteract(ev));
    world.afterEvents.entityLoad.subscribe(({ entity }) => this.onEntityLoad(entity));
    system.runInterval(() => this.onTick(), LittleHelpersAddon.TICK_INTERVAL);
    system.runInterval(() => this.onRefresh(), LittleHelpersAddon.REFRESH_INTERVAL);
  }

  /** Sneak + click on an owned helper mounts it; a plain click un-equips it (JSON toggles sit). */
  onInteract(ev) {
    const { player, target } = ev;
    const helper = this.shoulders.wrap(target);
    if (!helper || !helper.isOwnedBy(player)) return;

    if (!player.isSneaking) {
      system.run(() => helper.isValid && helper.unequip());
      return;
    }

    ev.cancel = true;
    system.run(() => {
      if (!player.isValid || !helper.isValid) return;
      if (this.shoulders.mount(player, helper) === "full") this.notify(player, "sag.helpers.full");
    });
  }

  onSneakHeld(player) {
    if (this.shoulders.dismountAll(player) > 0) this.notify(player, "sag.helpers.dropped");
  }

  onTick() {
    for (const player of world.getAllPlayers()) {
      this.sneak.tick(player, LittleHelpersAddon.TICK_INTERVAL);
    }
  }

  onRefresh() {
    for (const player of world.getAllPlayers()) {
      this.buffs.refresh(player);
      this.shoulders.remountStrays(player);
    }
  }

  /** A helper loaded with a stale shoulder family (not equipped) gets it removed. */
  onEntityLoad(entity) {
    const helper = this.shoulders.wrap(entity);
    if (helper && !helper.isEquipped) helper.unequip();
  }

  notify(player, translationKey) {
    player.onScreenDisplay.setActionBar({ translate: translationKey });
  }
}
