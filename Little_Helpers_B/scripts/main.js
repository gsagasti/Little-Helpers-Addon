// src/LittleHelpersAddon.ts
import {
  system as system2,
  world
} from "@minecraft/server";

// src/config.ts
var Config = {
  /** How many helpers fit on a player's shoulders (the player entity has 2 seats). */
  MAX_ON_SHOULDERS: 2,
  /** Buff duration given on every refresh. Long on purpose so it lingers after a fall knocks the helper off. */
  EFFECT_DURATION_TICKS: 200,
  /** How often buffs are refreshed and stray helpers re-mounted. */
  REFRESH_INTERVAL_TICKS: 20,
  /** How often sneaking is sampled. */
  SNEAK_SAMPLE_TICKS: 5,
  /** Hold sneak this long to drop every helper from the shoulders. */
  SNEAK_HOLD_TICKS: 30,
  /** An equipped helper that fell off gets re-seated when this close to its owner. */
  REMOUNT_DISTANCE: 2.5,
  /** When dropping helpers, equipped ones within this distance are released too. */
  RELEASE_DISTANCE: 6
};

// src/core/BuffService.ts
var BuffService = class {
  constructor(shoulders) {
    this.shoulders = shoulders;
  }
  refresh(player) {
    for (const helper of this.shoulders.ridersOf(player)) {
      helper.type.applyBuffs(player, Config.EFFECT_DURATION_TICKS);
    }
  }
};

// src/core/HelperRegistry.ts
var HelperRegistry = class {
  types = /* @__PURE__ */ new Map();
  register(type) {
    this.types.set(type.entityId, type);
    return this;
  }
  typeOf(entity) {
    if (!entity || !entity.isValid) return void 0;
    return this.types.get(entity.typeId);
  }
};

// src/core/ShoulderService.ts
import { system } from "@minecraft/server";

// src/core/Helper.ts
var Helper = class _Helper {
  constructor(entity, type) {
    this.entity = entity;
    this.type = type;
  }
  static EQUIPPED_PROP = "sag:equipped";
  static EVENT_EQUIP = "sag:equip";
  static EVENT_UNEQUIP = "sag:unequip";
  get isValid() {
    return this.entity.isValid;
  }
  /** Id of the player that tamed this helper, or undefined if wild. */
  get ownerId() {
    const tameable = this.entity.getComponent("minecraft:tameable");
    if (!tameable || !tameable.isTamed) return void 0;
    return tameable.tamedToPlayerId;
  }
  isOwnedBy(player) {
    return this.ownerId === player.id;
  }
  /** True while physically riding something (normally the owner's shoulder). */
  get isRiding() {
    const riding = this.entity.getComponent("minecraft:riding");
    return riding?.entityRidingOn !== void 0;
  }
  /** True when the owner put it on a shoulder and has not taken it off. */
  get isEquipped() {
    return this.entity.getDynamicProperty(_Helper.EQUIPPED_PROP) === true;
  }
  /** Marks it as equipped and gives it the family the shoulder seats accept. */
  equip() {
    this.entity.triggerEvent(_Helper.EVENT_EQUIP);
    this.entity.setDynamicProperty(_Helper.EQUIPPED_PROP, true);
  }
  /** Clears the equipped state and the shoulder family. */
  unequip() {
    this.entity.setDynamicProperty(_Helper.EQUIPPED_PROP, false);
    this.entity.triggerEvent(_Helper.EVENT_UNEQUIP);
  }
};

// src/core/ShoulderService.ts
var ShoulderService = class {
  constructor(registry) {
    this.registry = registry;
  }
  /** Wraps a raw entity as a Helper, or undefined if it is not a helper. */
  wrap(entity) {
    const type = this.registry.typeOf(entity);
    return type && entity ? new Helper(entity, type) : void 0;
  }
  /** Helpers currently riding on the player. */
  ridersOf(player) {
    const rideable = player.getComponent("minecraft:rideable");
    if (!rideable) return [];
    return rideable.getRiders().map((e) => this.wrap(e)).filter((h) => h !== void 0);
  }
  /**
   * Puts a helper on the player's shoulder. The shoulder family is applied by
   * an entity event, so the actual seating happens one tick later.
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
   * does not put them straight back. Returns how many were released.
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
    for (const helper of this.equippedNearby(player, Config.RELEASE_DISTANCE)) {
      helper.unequip();
      count++;
    }
    return count;
  }
  /** Re-seats equipped helpers that fell off and caught up with the owner. */
  remountStrays(player) {
    for (const helper of this.equippedNearby(player, Config.REMOUNT_DISTANCE)) {
      if (!this.hasFreeSeat(player)) return;
      this.seat(player, helper);
    }
  }
  hasFreeSeat(player) {
    return this.ridersOf(player).length < Config.MAX_ON_SHOULDERS;
  }
  /** Equipped, owned, not-riding helpers within `distance` of the player. */
  equippedNearby(player, distance) {
    return player.dimension.getEntities({ families: ["helper"], location: player.location, maxDistance: distance }).map((e) => this.wrap(e)).filter(
      (h) => h !== void 0 && h.isEquipped && h.isOwnedBy(player) && !h.isRiding
    );
  }
  seat(player, helper) {
    const rideable = player.getComponent("minecraft:rideable");
    return rideable !== void 0 && rideable.addRider(helper.entity);
  }
};

// src/core/SneakWatcher.ts
var SneakWatcher = class {
  constructor(holdTicks, onHeld) {
    this.holdTicks = holdTicks;
    this.onHeld = onHeld;
  }
  sneakingFor = /* @__PURE__ */ new Map();
  tick(player, elapsedTicks) {
    const before = this.sneakingFor.get(player.id) ?? 0;
    const now = player.isSneaking ? before + elapsedTicks : 0;
    this.sneakingFor.set(player.id, now);
    if (before < this.holdTicks && now >= this.holdTicks) this.onHeld(player);
  }
};

// src/core/HelperType.ts
var HelperType = class {
  constructor(entityId, effects) {
    this.entityId = entityId;
    this.effects = effects;
  }
  /** Applies this helper's buffs to the player for `durationTicks`. */
  applyBuffs(player, durationTicks) {
    for (const fx of this.effects) {
      player.addEffect(fx.id, durationTicks, {
        amplifier: fx.amplifier,
        showParticles: false
      });
    }
  }
};

// src/helpers/Froggy.ts
var Froggy = class _Froggy extends HelperType {
  static ENTITY_ID = "sag:froggy";
  constructor() {
    super(_Froggy.ENTITY_ID, [
      { id: "jump_boost", amplifier: 0 },
      { id: "slow_falling", amplifier: 0 }
    ]);
  }
};

// src/LittleHelpersAddon.ts
var LittleHelpersAddon = class {
  registry = new HelperRegistry().register(new Froggy());
  shoulders = new ShoulderService(this.registry);
  buffs = new BuffService(this.shoulders);
  sneak = new SneakWatcher(Config.SNEAK_HOLD_TICKS, (p) => this.onSneakHeld(p));
  start() {
    world.beforeEvents.playerInteractWithEntity.subscribe((ev) => this.onInteract(ev));
    world.afterEvents.entityLoad.subscribe(({ entity }) => this.onEntityLoad(entity));
    system2.runInterval(() => this.onSneakSample(), Config.SNEAK_SAMPLE_TICKS);
    system2.runInterval(() => this.onRefresh(), Config.REFRESH_INTERVAL_TICKS);
  }
  /** Sneak + click on an owned helper mounts it; a plain click un-equips it (the entity JSON toggles sit). */
  onInteract(ev) {
    const { player, target } = ev;
    const helper = this.shoulders.wrap(target);
    if (!helper || !helper.isOwnedBy(player)) return;
    if (!player.isSneaking) {
      system2.run(() => {
        if (helper.isValid) helper.unequip();
      });
      return;
    }
    ev.cancel = true;
    system2.run(() => {
      if (!player.isValid || !helper.isValid) return;
      if (this.shoulders.mount(player, helper) === "full") this.notify(player, "sag.helpers.full");
    });
  }
  onSneakHeld(player) {
    if (this.shoulders.dismountAll(player) > 0) this.notify(player, "sag.helpers.dropped");
  }
  onSneakSample() {
    for (const player of world.getAllPlayers()) {
      this.sneak.tick(player, Config.SNEAK_SAMPLE_TICKS);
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
};

// src/main.ts
new LittleHelpersAddon().start();
