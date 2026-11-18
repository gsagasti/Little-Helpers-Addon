import type { Entity, Player } from "@minecraft/server";
import type { HelperType } from "./HelperType.js";

/**
 * A live helper entity in the world. Wraps the raw entity with the addon's
 * own state: owner, and whether the owner "equipped" it on a shoulder
 * (persisted as a dynamic property so it survives reloads).
 */
export class Helper {
  private static readonly EQUIPPED_PROP = "sag:equipped";
  private static readonly EVENT_EQUIP = "sag:equip";
  private static readonly EVENT_UNEQUIP = "sag:unequip";

  constructor(
    public readonly entity: Entity,
    public readonly type: HelperType,
  ) {}

  get isValid(): boolean {
    return this.entity.isValid;
  }

  /** Id of the player that tamed this helper, or undefined if wild. */
  get ownerId(): string | undefined {
    const tameable = this.entity.getComponent("minecraft:tameable");
    if (!tameable || !tameable.isTamed) return undefined;
    return tameable.tamedToPlayerId;
  }

  isOwnedBy(player: Player): boolean {
    return this.ownerId === player.id;
  }

  /** True while physically riding something (normally the owner's shoulder). */
  get isRiding(): boolean {
    const riding = this.entity.getComponent("minecraft:riding");
    return riding?.entityRidingOn !== undefined;
  }

  /** True when the owner put it on a shoulder and has not taken it off. */
  get isEquipped(): boolean {
    return this.entity.getDynamicProperty(Helper.EQUIPPED_PROP) === true;
  }

  /** Marks it as equipped and gives it the family the shoulder seats accept. */
  equip(): void {
    this.entity.triggerEvent(Helper.EVENT_EQUIP);
    this.entity.setDynamicProperty(Helper.EQUIPPED_PROP, true);
  }

  /** Clears the equipped state and the shoulder family. */
  unequip(): void {
    this.entity.setDynamicProperty(Helper.EQUIPPED_PROP, false);
    this.entity.triggerEvent(Helper.EVENT_UNEQUIP);
  }
}
