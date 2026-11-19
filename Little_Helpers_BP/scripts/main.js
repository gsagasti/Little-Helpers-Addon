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
  FOXY_LOOT_CHANCE: 0.35
};

// src/helpers.ts
var HelperType = class {
  constructor(entityId, effects) {
    this.entityId = entityId;
    this.effects = effects;
  }
  // Each extra helper of the same type on the shoulders raises the effect level by one
  applyBuffs(player, durationTicks, stacks) {
    for (const fx of this.effects) {
      player.addEffect(fx.id, durationTicks, { amplifier: fx.amplifier + stacks - 1, showParticles: false });
    }
  }
  onOwnerKill(_owner, _victim) {
  }
};
var Froggy = class _Froggy extends HelperType {
  static ENTITY_ID = "sag:froggy";
  constructor() {
    super(_Froggy.ENTITY_ID, [
      { id: "jump_boost", amplifier: 0 },
      { id: "slow_falling", amplifier: 0 }
    ]);
  }
};
var Foxy = class _Foxy extends HelperType {
  static ENTITY_ID = "sag:foxy";
  constructor() {
    super(_Foxy.ENTITY_ID, []);
  }
  onOwnerKill(owner, victim) {
    if (Math.random() >= Config.FOXY_LOOT_CHANCE) return;
    if (!victim.typeId.startsWith("minecraft:") || victim.typeId === "minecraft:player") return;
    const { x, y, z } = victim.location;
    const table = `entities/${victim.typeId.slice("minecraft:".length)}`;
    try {
      victim.dimension.runCommand(`loot spawn ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)} loot "${table}"`);
      owner.onScreenDisplay.setActionBar({ translate: "sag.helpers.foxy_loot" });
    } catch {
    }
  }
};
var Batty = class _Batty extends HelperType {
  static ENTITY_ID = "sag:batty";
  constructor() {
    super(_Batty.ENTITY_ID, [{ id: "night_vision", amplifier: 0 }]);
  }
};
var HELPER_TYPES = [new Froggy(), new Foxy(), new Batty()];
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
    world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => this.onEntityDie(deadEntity, damageSource.damagingEntity));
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
  onEntityDie(victim, killer) {
    const dead = world.getAllPlayers().find((p) => p.id === victim.id);
    if (dead) {
      this.dismountAll(dead);
      return;
    }
    const owner = killer && world.getAllPlayers().find((p) => p.id === killer.id);
    if (!owner || Helper.from(victim)) return;
    for (const helper of this.ridersOf(owner)) helper.type.onOwnerKill(owner, victim);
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

// src/main.ts
new LittleHelpersAddon().start();
