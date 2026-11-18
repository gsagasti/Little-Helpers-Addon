import { HelperType } from "../core/HelperType.js";

/** Froggy: Jump Boost I and Slow Falling while on the shoulder. */
export class Froggy extends HelperType {
  static readonly ENTITY_ID = "sag:froggy";

  constructor() {
    super(Froggy.ENTITY_ID, [
      { id: "jump_boost", amplifier: 0 },
      { id: "slow_falling", amplifier: 0 },
    ]);
  }
}
