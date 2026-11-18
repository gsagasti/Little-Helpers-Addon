import type { Entity } from "@minecraft/server";
import type { HelperType } from "./HelperType.js";

/** Knows every helper type in the addon, keyed by entity identifier. */
export class HelperRegistry {
  private readonly types = new Map<string, HelperType>();

  register(type: HelperType): this {
    this.types.set(type.entityId, type);
    return this;
  }

  typeOf(entity: Entity | undefined): HelperType | undefined {
    if (!entity || !entity.isValid) return undefined;
    return this.types.get(entity.typeId);
  }
}
