import type { Entity, Player } from "@minecraft/server";

export interface HelperEffect {
  readonly id: string;
  readonly amplifier: number;
}

export abstract class HelperType {
  protected constructor(
    public readonly entityId: string,
    private readonly effects: readonly HelperEffect[],
  ) {}

  applyBuffs(player: Player, durationTicks: number): void {
    for (const fx of this.effects) {
      player.addEffect(fx.id, durationTicks, { amplifier: fx.amplifier, showParticles: false });
    }
  }
}

export class Froggy extends HelperType {
  static readonly ENTITY_ID = "sag:froggy";

  constructor() {
    super(Froggy.ENTITY_ID, [
      { id: "jump_boost", amplifier: 0 },
      { id: "slow_falling", amplifier: 0 },
    ]);
  }
}

export const HELPER_TYPES: readonly HelperType[] = [new Froggy()];

// A live helper entity. "Equipped" = the owner put it on a shoulder and has not taken it off;
// it is stored as a dynamic property so it survives world reloads.
export class Helper {
  private static readonly EQUIPPED_PROP = "sag:equipped";

  static from(entity: Entity | undefined): Helper | undefined {
    if (!entity || !entity.isValid) return undefined;
    const type = HELPER_TYPES.find((t) => t.entityId === entity.typeId);
    return type ? new Helper(entity, type) : undefined;
  }

  private constructor(
    public readonly entity: Entity,
    public readonly type: HelperType,
  ) {}

  get isValid(): boolean {
    return this.entity.isValid;
  }

  isOwnedBy(player: Player): boolean {
    const tameable = this.entity.getComponent("minecraft:tameable");
    return tameable?.isTamed === true && tameable.tamedToPlayerId === player.id;
  }

  get isRiding(): boolean {
    return this.entity.getComponent("minecraft:riding")?.entityRidingOn !== undefined;
  }

  get isEquipped(): boolean {
    return this.entity.getDynamicProperty(Helper.EQUIPPED_PROP) === true;
  }

  // sag:equip / sag:unequip toggle the parrot_tame family that the player's shoulder seats require
  equip(): void {
    this.entity.triggerEvent("sag:equip");
    this.entity.setDynamicProperty(Helper.EQUIPPED_PROP, true);
  }

  unequip(): void {
    this.entity.setDynamicProperty(Helper.EQUIPPED_PROP, false);
    this.entity.triggerEvent("sag:unequip");
  }
}
