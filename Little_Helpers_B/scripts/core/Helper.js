/**
 * A live helper entity in the world. Wraps the raw entity with the addon's
 * own state: owner, and whether the owner "equipped" it on a shoulder
 * (persisted as a dynamic property so it survives reloads).
 */
export class Helper {
  static EQUIPPED_PROP = "sag:equipped";
  static EVENT_EQUIP = "sag:equip";
  static EVENT_UNEQUIP = "sag:unequip";

  /**
   * @param {import("@minecraft/server").Entity} entity
   * @param {import("./HelperType.js").HelperType} type
   */
  constructor(entity, type) {
    this.entity = entity;
    this.type = type;
  }

  get isValid() {
    return this.entity.isValid;
  }

  /** Id of the player that tamed this helper, or undefined if wild. */
  get ownerId() {
    const tameable = this.entity.getComponent("minecraft:tameable");
    if (!tameable || !tameable.isTamed) return undefined;
    return tameable.tamedToPlayerId;
  }

  /** @param {import("@minecraft/server").Player} player */
  isOwnedBy(player) {
    return this.ownerId === player.id;
  }

  /** True while physically riding something (normally the owner's shoulder). */
  get isRiding() {
    const riding = this.entity.getComponent("minecraft:riding");
    return !!(riding && riding.entityRidingOn);
  }

  /** True when the owner put it on a shoulder and has not taken it off. */
  get isEquipped() {
    return this.entity.getDynamicProperty(Helper.EQUIPPED_PROP) === true;
  }

  /** Marks it as equipped and gives it the family the shoulder seats accept. */
  equip() {
    this.entity.triggerEvent(Helper.EVENT_EQUIP);
    this.entity.setDynamicProperty(Helper.EQUIPPED_PROP, true);
  }

  /** Clears the equipped state and the shoulder family. */
  unequip() {
    this.entity.setDynamicProperty(Helper.EQUIPPED_PROP, false);
    this.entity.triggerEvent(Helper.EVENT_UNEQUIP);
  }
}
