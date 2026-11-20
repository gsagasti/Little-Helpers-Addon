// src/addon.ts
import { system, world } from "@minecraft/server";

// src/config.ts
var Config = {
  MAX_ON_SHOULDERS: 2,
  EFFECT_DURATION_TICKS: 400,
  // over 10 s, or night vision flickers as it would be about to expire
  REFRESH_INTERVAL_TICKS: 20,
  SNEAK_SAMPLE_TICKS: 5,
  SNEAK_HOLD_TICKS: 30,
  REMOUNT_DISTANCE: 2.5,
  RELEASE_DISTANCE: 6,
  INCUBATION_TICKS: 600,
  // DEBUG: 30 s. The real value is 6000 (5 min)
  FIRST_CRACK_AT: 0.4,
  // shares of the incubation after which the shell shows light, then deep cracks
  DEEP_CRACK_AT: 0.7,
  HATCH_TICKS: 40,
  EGG_TICK_INTERVAL: 20
};

// src/helpers.ts
var HELPER_TYPES = [];
var Helper = class _Helper {
  constructor(entity, type) {
    this.entity = entity;
    this.type = type;
  }
  static EQUIPPED_PROP = "sag:equipped";
  static from(entity) {
    if (!entity || !entity.isValid) return void 0;
    const type = HELPER_TYPES.find((t) => t.entityId === entity.typeId);
    return type ? new _Helper(entity, type) : void 0;
  }
  get isValid() {
    return this.entity.isValid;
  }
  isOwnedBy(player) {
    const tameable = this.entity.getComponent("minecraft:tameable");
    return tameable?.isTamed === true && tameable.tamedToPlayerId === player.id;
  }
  get isRiding() {
    return this.entity.getComponent("minecraft:riding")?.entityRidingOn !== void 0;
  }
  get isEquipped() {
    return this.entity.getDynamicProperty(_Helper.EQUIPPED_PROP) === true;
  }
  // sag:equip / sag:unequip toggle the parrot_tame family that the player's shoulder seats require
  equip() {
    this.entity.triggerEvent("sag:equip");
    this.entity.setDynamicProperty(_Helper.EQUIPPED_PROP, true);
  }
  unequip() {
    this.entity.setDynamicProperty(_Helper.EQUIPPED_PROP, false);
    this.entity.triggerEvent("sag:unequip");
  }
};

// src/addon.ts
var LittleHelpersAddon = class {
  sneakTicks = /* @__PURE__ */ new Map();
  start() {
    world.beforeEvents.playerInteractWithEntity.subscribe((event) => this.onInteract(event));
    world.afterEvents.entityLoad.subscribe(({ entity }) => this.onEntityLoad(entity));
    world.afterEvents.entityDie.subscribe(({ deadEntity }) => this.onEntityDie(deadEntity));
    system.runInterval(() => this.sampleSneak(), Config.SNEAK_SAMPLE_TICKS);
    system.runInterval(() => this.refresh(), Config.REFRESH_INTERVAL_TICKS);
  }
  // Sneak + click mounts the helper. A plain click is left to the entity JSON (sit / stand).
  onInteract(event) {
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
  onEntityLoad(entity) {
    const helper = Helper.from(entity);
    if (helper && !helper.isEquipped) helper.unequip();
  }
  // the owner dying drops the helpers for good; they still follow on foot after respawn
  onEntityDie(victim) {
    const dead = world.getAllPlayers().find((p) => p.id === victim.id);
    if (dead) this.dismountAll(dead);
  }
  sampleSneak() {
    for (const player of world.getAllPlayers()) {
      const before = this.sneakTicks.get(player.id) ?? 0;
      const now = player.isSneaking ? before + Config.SNEAK_SAMPLE_TICKS : 0;
      this.sneakTicks.set(player.id, now);
      if (before < Config.SNEAK_HOLD_TICKS && now >= Config.SNEAK_HOLD_TICKS) this.dismountAll(player);
    }
  }
  refresh() {
    for (const player of world.getAllPlayers()) {
      const stacks = /* @__PURE__ */ new Map();
      for (const helper of this.ridersOf(player)) stacks.set(helper.type, (stacks.get(helper.type) ?? 0) + 1);
      for (const [type, count] of stacks) type.applyBuffs(player, Config.EFFECT_DURATION_TICKS, count);
      this.remountStrays(player);
    }
  }
  ridersOf(player) {
    const riders = player.getComponent("minecraft:rideable")?.getRiders() ?? [];
    return riders.map(Helper.from).filter((h) => h !== void 0);
  }
  mount(player, helper) {
    if (helper.isRiding) return true;
    if (this.ridersOf(player).length >= Config.MAX_ON_SHOULDERS) return false;
    helper.equip();
    system.runTimeout(() => {
      if (!player.isValid || !helper.isValid) return;
      if (player.getComponent("minecraft:rideable")?.addRider(helper.entity)) {
        player.onScreenDisplay.setActionBar({
          translate: "sag.helpers.mounted",
          with: { rawtext: [{ translate: `entity.${helper.entity.typeId}.name` }] }
        });
      } else {
        helper.unequip();
      }
    }, 1);
    return true;
  }
  dismountAll(player) {
    const rideable = player.getComponent("minecraft:rideable");
    if (!rideable) return;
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
    if (count > 0) player.onScreenDisplay.setActionBar({ translate: "sag.helpers.dropped" });
  }
  // The game knocks shoulder riders off on falls and in water; equipped ones get re-seated when they catch up
  remountStrays(player) {
    for (const helper of this.equippedNearby(player, Config.REMOUNT_DISTANCE)) {
      if (this.ridersOf(player).length >= Config.MAX_ON_SHOULDERS) return;
      player.getComponent("minecraft:rideable")?.addRider(helper.entity);
    }
  }
  equippedNearby(player, distance) {
    return player.dimension.getEntities({ families: ["helper"], location: player.location, maxDistance: distance }).map(Helper.from).filter((h) => h !== void 0 && h.isEquipped && h.isOwnedBy(player) && !h.isRiding);
  }
};

// src/incubation.ts
import {
  EquipmentSlot,
  GameMode,
  ItemStack,
  system as system2,
  world as world2
} from "@minecraft/server";
var Incubation = class _Incubation {
  static EGG_ITEM = "sag:fire_dragon_egg";
  static EGG_ENTITY = "sag:fire_dragon_egg_entity";
  static DRAGON = "sag:fire_dragon";
  static INCUBATOR = "sag:incubator";
  static PROGRESS_PROP = "sag:progress";
  static HEAT_SOURCES = [
    "minecraft:campfire",
    "minecraft:soul_campfire",
    "minecraft:fire",
    "minecraft:soul_fire",
    "minecraft:lava",
    "minecraft:flowing_lava",
    "minecraft:magma"
  ];
  start() {
    world2.beforeEvents.playerInteractWithBlock.subscribe((event) => this.onUseOnBlock(event));
    world2.afterEvents.entityHitEntity.subscribe((event) => this.onHit(event));
    system2.runInterval(() => this.tick(), Config.EGG_TICK_INTERVAL);
  }
  onUseOnBlock(event) {
    const { player, block } = event;
    if (block.typeId !== _Incubation.INCUBATOR || event.itemStack?.typeId !== _Incubation.EGG_ITEM) return;
    event.cancel = true;
    if (!event.isFirstEvent) return;
    system2.run(() => {
      if (!player.isValid || !block.isValid) return;
      const nest = { x: block.x + 0.5, y: block.y + 0.375, z: block.z + 0.5 };
      const occupied = block.dimension.getEntities({ type: _Incubation.EGG_ENTITY, location: nest, maxDistance: 0.6 }).length > 0;
      if (occupied) {
        player.onScreenDisplay.setActionBar({ translate: "sag.incubator.occupied" });
        return;
      }
      block.dimension.spawnEntity(_Incubation.EGG_ENTITY, nest);
      block.dimension.playSound("block.turtle_egg.drop", nest);
      if (player.getGameMode() !== GameMode.Creative) {
        player.getComponent("minecraft:equippable")?.setEquipment(EquipmentSlot.Mainhand, void 0);
      }
    });
  }
  // Hitting the egg takes it back out as an item; its progress is lost
  onHit(event) {
    const egg = event.hitEntity;
    if (egg.typeId !== _Incubation.EGG_ENTITY || !egg.isValid) return;
    this.popOut(egg);
  }
  tick() {
    for (const dimensionId of ["overworld", "nether", "the_end"]) {
      for (const egg of world2.getDimension(dimensionId).getEntities({ type: _Incubation.EGG_ENTITY })) {
        const incubator = egg.dimension.getBlock(egg.location);
        if (!incubator) continue;
        if (incubator.typeId !== _Incubation.INCUBATOR) {
          this.popOut(egg);
          continue;
        }
        this.incubate(egg, this.isHeated(incubator));
      }
    }
  }
  incubate(egg, heated) {
    let progress = egg.getDynamicProperty(_Incubation.PROGRESS_PROP) ?? 0;
    const hatching = progress >= Config.INCUBATION_TICKS;
    if (heated || hatching) progress += Config.EGG_TICK_INTERVAL;
    egg.setDynamicProperty(_Incubation.PROGRESS_PROP, progress);
    if (progress >= Config.INCUBATION_TICKS + Config.HATCH_TICKS) {
      this.hatch(egg);
      return;
    }
    const share = progress / Config.INCUBATION_TICKS;
    const stage = share >= 1 ? 3 : share >= Config.DEEP_CRACK_AT ? 2 : share >= Config.FIRST_CRACK_AT ? 1 : 0;
    if (stage < 3 && stage > egg.getProperty("sag:stage")) egg.dimension.playSound("block.turtle_egg.crack", egg.location);
    egg.setProperty("sag:stage", stage);
    egg.setProperty("sag:heated", heated);
  }
  isHeated(incubator) {
    const below = incubator.below();
    if (!below || !_Incubation.HEAT_SOURCES.includes(below.typeId)) return false;
    return below.permutation.getState("extinguished") !== true;
  }
  // The shell breaks and the baby dragon appears on top of the incubator, on its own
  hatch(egg) {
    const { dimension, location } = egg;
    dimension.spawnParticle("minecraft:egg_destroy_emitter", { x: location.x, y: location.y + 0.3, z: location.z });
    dimension.playSound("block.turtle_egg.break", location);
    dimension.spawnEntity(_Incubation.DRAGON, { x: location.x, y: location.y + 0.35, z: location.z });
    egg.remove();
  }
  popOut(egg) {
    egg.dimension.spawnItem(new ItemStack(_Incubation.EGG_ITEM, 1), egg.location);
    egg.remove();
  }
};

// src/main.ts
new LittleHelpersAddon().start();
new Incubation().start();
