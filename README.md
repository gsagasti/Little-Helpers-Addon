# Little Helpers

Addon de Minecraft Bedrock: mini animales que se doman, te siguen, se sientan y se suben a tus hombros (máximo 2) para darte buffs.

## Helpers
Aparecen raramente en su bioma (peso 1 contra ~10 del animal vanilla, siempre de a uno) y también por huevo de spawn. Se doman con su ítem, 1 de cada 3 intentos.

### Froggy (`sag:froggy`)
- Pantanos y manglares. Se doma con slime ball.
- Click (sin agacharse): sentar / levantar. Sentado se queda en el lugar; parado te sigue y se teletransporta si te alejás más de 12 bloques.
- Agachado + click: se sube al hombro. Mientras está en el hombro te da Jump Boost y Slow Falling, renovados cada segundo con 20 s de duración (siguen unos segundos si se baja). Dos del mismo tipo acumulan: dos Froggy dan Jump Boost II.
- Si el juego lo baja del hombro (caída, agua), se vuelve a subir solo cuando te alcanza.
- Mantener agachado 1,5 s: bajar todos los helpers.
- Al morir el dueño se bajan y quedan como helpers normales.

### Foxy (`sag:foxy`)
- Taiga y grove. Se doma con sweet berries.
- Looting: cuando matás un mob con Foxy en el hombro, 35 % de chance de una tirada extra de su loot. Dos Foxy, dos chances.

### Batty (`sag:batty`)
- Cuevas oscuras del overworld. Se doma con glow berries.
- Night Vision mientras está en el hombro. Dos no suman nada.

El resto (sentar, seguir, hombro) es igual para todos.

## Carpetas
- `Little_Helpers_BP`: behavior pack (entidad JSON y el script compilado `scripts/main.js`, generado, no se edita a mano).
- `src/`: código fuente en TypeScript. `main.ts` arranca `LittleHelpersAddon` (`addon.ts`), que maneja hombro, buffs y sneak. `helpers.ts` tiene `HelperType`, `Froggy` y `Helper`. Los números ajustables están en `config.ts`.
- `Little_Helpers_RP`: resource pack (modelo vanilla del frog escalado 0.6, textura teal, sonidos, textos).

## Desarrollo
Requiere Node 22+. Primera vez:
```powershell
npm install
```
Compilar (typecheck + bundle con esbuild):
```powershell
npm run build
```
`npm run dev` deja un watcher: cada vez que guardás en `src/` o en los packs, recompila lo que haga falta y copia los packs a Minecraft. Después, en el juego: `/reload` si tocaste script, salir y entrar al mundo si tocaste JSON o resource pack.

## Probar
Compila y copia ambos packs a la carpeta de desarrollo de Minecraft:
```powershell
.\deploy.ps1
```
Después en Minecraft: crear o abrir un mundo, activar ambos packs en Behavior Packs / Resource Packs (dentro del mundo), y en Experimentos no hace falta nada: el script usa la API estable `@minecraft/server` 2.11.0 (Minecraft 1.26.60+). Formatos: entidades BP 1.26.50, client entities 1.10.0, como los samples vanilla.
