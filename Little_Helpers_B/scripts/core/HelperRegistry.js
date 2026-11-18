/**
 * Knows every helper type in the addon, keyed by entity identifier.
 */
export class HelperRegistry {
  constructor() {
    /** @type {Map<string, import("./HelperType.js").HelperType>} */
    this.types = new Map();
  }

  /** @param {import("./HelperType.js").HelperType} type */
  register(type) {
    this.types.set(type.entityId, type);
    return this;
  }

  /** @param {import("@minecraft/server").Entity | undefined} entity */
  typeOf(entity) {
    if (!entity || !entity.isValid) return undefined;
    return this.types.get(entity.typeId);
  }

  /** @param {import("@minecraft/server").Entity | undefined} entity */
  isHelper(entity) {
    return this.typeOf(entity) !== undefined;
  }
}
