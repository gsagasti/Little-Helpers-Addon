import {
  EquipmentSlot,
  GameMode,
  system,
  world,
  type Entity,
  type Player,
  type PlayerInteractWithEntityBeforeEvent,
} from "@minecraft/server";
import { Config } from "./config.js";

// Baby dragons age while their chunk is loaded and turn adult through the sag:grow_up entity event.
// A golden apple from the owner skips part of the wait.
export class Growth {
  private static readonly DRAGON = "sag:fire_dragon";
  private static readonly FOOD = "minecraft:golden_apple";
  private static readonly AGE_PROP = "sag:age";

  start(): void {
    world.beforeEvents.playerInteractWithEntity.subscribe((event) => this.onInteract(event));
    system.runInterval(() => this.tick(), Config.GROWTH_TICK_INTERVAL);
  }

  private tick(): void {
    for (const dimensionId of ["overworld", "nether", "the_end"]) {
      for (const dragon of world.getDimension(dimensionId).getEntities({ type: Growth.DRAGON })) {
        if (dragon.getProperty("sag:adult") === true) continue;
        this.age(dragon, Config.GROWTH_TICK_INTERVAL);
      }
    }
  }

  // A hurt baby is left alone so the apple heals it instead (the entity JSON handles that)
  private onInteract(event: PlayerInteractWithEntityBeforeEvent): void {
    const { player, target } = event;
    if (target.typeId !== Growth.DRAGON || event.itemStack?.typeId !== Growth.FOOD) return;
    if (target.getProperty("sag:adult") === true) return;
    const tameable = target.getComponent("minecraft:tameable");
    if (tameable?.isTamed !== true || tameable.tamedToPlayerId !== player.id) return;
    const health = target.getComponent("minecraft:health");
    if (health && health.currentValue < health.effectiveMax) return;

    event.cancel = true;
    system.run(() => {
      if (!player.isValid || !target.isValid) return;
      const left = Config.GROW_TICKS - ((target.getDynamicProperty(Growth.AGE_PROP) as number | undefined) ?? 0);
      this.eatOne(player);
      target.dimension.spawnParticle("minecraft:crop_growth_emitter", target.location);
      this.age(target, left * Config.APPLE_GROWTH_SHARE);
    });
  }

  private age(dragon: Entity, ticks: number): void {
    const age = ((dragon.getDynamicProperty(Growth.AGE_PROP) as number | undefined) ?? 0) + ticks;
    dragon.setDynamicProperty(Growth.AGE_PROP, age);
    if (age < Config.GROW_TICKS) return;
    dragon.triggerEvent("sag:grow_up");
    const { dimension, location } = dragon;
    dimension.spawnParticle("minecraft:heart_particle", { x: location.x, y: location.y + 0.8, z: location.z });
    dimension.spawnParticle("minecraft:crop_growth_emitter", location);
    for (let i = 0; i < 16; i++) {
      dimension.spawnParticle("minecraft:totem_particle", {
        x: location.x + Math.random() - 0.5,
        y: location.y + Math.random() * 0.8,
        z: location.z + Math.random() - 0.5,
      });
    }
  }

  private eatOne(player: Player): void {
    if (player.getGameMode() === GameMode.Creative) return;
    const equippable = player.getComponent("minecraft:equippable");
    const held = equippable?.getEquipment(EquipmentSlot.Mainhand);
    if (!equippable || !held) return;
    if (held.amount > 1) {
      held.amount -= 1;
      equippable.setEquipment(EquipmentSlot.Mainhand, held);
    } else {
      equippable.setEquipment(EquipmentSlot.Mainhand, undefined);
    }
  }
}
