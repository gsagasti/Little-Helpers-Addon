import {
  EquipmentSlot,
  GameMode,
  ItemStack,
  system,
  world,
  type Block,
  type Entity,
  type EntityHitEntityAfterEvent,
  type PlayerInteractWithBlockBeforeEvent,
} from "@minecraft/server";
import { Config } from "./config.js";

// An egg item used on an incubator becomes an egg entity resting in it. While something hot sits
// under the incubator the egg gains progress; without heat it just waits and keeps what it had.
export class Incubation {
  private static readonly EGG_ITEM = "sag:fire_dragon_egg";
  private static readonly EGG_ENTITY = "sag:fire_dragon_egg_entity";
  private static readonly DRAGON = "sag:fire_dragon";
  private static readonly INCUBATOR = "sag:incubator";
  private static readonly PROGRESS_PROP = "sag:progress";
  private static readonly HEAT_SOURCES = [
    "minecraft:campfire",
    "minecraft:soul_campfire",
    "minecraft:fire",
    "minecraft:soul_fire",
    "minecraft:lava",
    "minecraft:flowing_lava",
    "minecraft:magma",
  ];

  start(): void {
    world.beforeEvents.playerInteractWithBlock.subscribe((event) => this.onUseOnBlock(event));
    world.afterEvents.entityHitEntity.subscribe((event) => this.onHit(event));
    system.runInterval(() => this.tick(), Config.EGG_TICK_INTERVAL);
  }

  private onUseOnBlock(event: PlayerInteractWithBlockBeforeEvent): void {
    const { player, block } = event;
    if (block.typeId !== Incubation.INCUBATOR || event.itemStack?.typeId !== Incubation.EGG_ITEM) return;
    event.cancel = true;
    if (!event.isFirstEvent) return;

    system.run(() => {
      if (!player.isValid || !block.isValid) return;
      const nest = { x: block.x + 0.5, y: block.y + 0.375, z: block.z + 0.5 };
      const occupied = block.dimension.getEntities({ type: Incubation.EGG_ENTITY, location: nest, maxDistance: 0.6 }).length > 0;
      if (occupied) {
        player.onScreenDisplay.setActionBar({ translate: "sag.incubator.occupied" });
        return;
      }
      block.dimension.spawnEntity(Incubation.EGG_ENTITY, nest);
      block.dimension.playSound("block.turtle_egg.drop", nest);
      if (player.getGameMode() !== GameMode.Creative) {
        player.getComponent("minecraft:equippable")?.setEquipment(EquipmentSlot.Mainhand, undefined);
      }
    });
  }

  // Hitting the egg takes it back out as an item; its progress is lost
  private onHit(event: EntityHitEntityAfterEvent): void {
    const egg = event.hitEntity;
    if (egg.typeId !== Incubation.EGG_ENTITY || !egg.isValid) return;
    this.popOut(egg);
  }

  private tick(): void {
    for (const dimensionId of ["overworld", "nether", "the_end"]) {
      for (const egg of world.getDimension(dimensionId).getEntities({ type: Incubation.EGG_ENTITY })) {
        const incubator = egg.dimension.getBlock(egg.location);
        if (!incubator) continue; // chunk not loaded yet
        if (incubator.typeId !== Incubation.INCUBATOR) {
          this.popOut(egg);
          continue;
        }
        this.incubate(egg, this.isHeated(incubator));
      }
    }
  }

  private incubate(egg: Entity, heated: boolean): void {
    let progress = (egg.getDynamicProperty(Incubation.PROGRESS_PROP) as number | undefined) ?? 0;
    const hatching = progress >= Config.INCUBATION_TICKS;
    // once it starts hatching it finishes on its own, heat or not
    if (heated || hatching) progress += Config.EGG_TICK_INTERVAL;
    egg.setDynamicProperty(Incubation.PROGRESS_PROP, progress);

    if (progress >= Config.INCUBATION_TICKS + Config.HATCH_TICKS) {
      this.hatch(egg);
      return;
    }
    const share = progress / Config.INCUBATION_TICKS;
    const stage = share >= 1 ? 3 : share >= Config.DEEP_CRACK_AT ? 2 : share >= Config.FIRST_CRACK_AT ? 1 : 0;
    if (stage < 3 && stage > (egg.getProperty("sag:stage") as number)) egg.dimension.playSound("block.turtle_egg.crack", egg.location);
    egg.setProperty("sag:stage", stage);
    egg.setProperty("sag:heated", heated);
    if (heated) this.emitHeat(egg, stage);
  }

  // Flames lick around the egg while it is warm, and it starts to smoke once the shell is deeply cracked
  private emitHeat(egg: Entity, stage: number): void {
    const { dimension, location } = egg;
    for (let i = 0; i < 3; i++) {
      const angle = Math.random() * Math.PI * 2;
      dimension.spawnParticle("minecraft:basic_flame_particle", {
        x: location.x + Math.cos(angle) * 0.32,
        y: location.y + 0.05,
        z: location.z + Math.sin(angle) * 0.32,
      });
    }
    if (stage >= 2) dimension.spawnParticle("minecraft:basic_smoke_particle", { x: location.x, y: location.y + 0.6, z: location.z });
  }

  private isHeated(incubator: Block): boolean {
    const below = incubator.below();
    if (!below || !Incubation.HEAT_SOURCES.includes(below.typeId)) return false;
    return below.permutation.getState("extinguished") !== true;
  }

  // The shell breaks and the baby dragon appears on top of the incubator, on its own
  private hatch(egg: Entity): void {
    const { dimension, location } = egg;
    dimension.spawnParticle("minecraft:egg_destroy_emitter", { x: location.x, y: location.y + 0.3, z: location.z });
    dimension.playSound("block.turtle_egg.break", location);
    dimension.spawnEntity(Incubation.DRAGON, { x: location.x, y: location.y + 0.35, z: location.z });
    egg.remove();
  }

  private popOut(egg: Entity): void {
    egg.dimension.spawnItem(new ItemStack(Incubation.EGG_ITEM, 1), egg.location);
    egg.remove();
  }
}
