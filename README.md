# Little Helpers

Addon de Minecraft Bedrock: mini animales que se doman, te siguen, se sientan y se suben a tus hombros (máximo 2) para darte buffs.

## Froggy (`sag:froggy`)
- Se obtiene con su huevo de spawn (no aparece naturalmente).
- Domar: slime ball, 1 de cada 3 intentos.
- Click (sin agacharse): sentar / levantar. Sentado se queda en el lugar; parado te sigue y se teletransporta si te alejás más de 12 bloques.
- Agachado + click: se sube al hombro. Mientras está en el hombro te da Jump Boost I y Slow Falling, renovados cada segundo con 10 s de duración (siguen unos segundos si se baja).
- Si el juego lo baja del hombro (caída, agua), se vuelve a subir solo cuando te alcanza.
- Mantener agachado 1,5 s: bajar todos los helpers.

## Carpetas
- `Little_Helpers_B`: behavior pack (entidad y script). El script es OOP: `main.js` arranca `LittleHelpersAddon`, que conecta eventos con los servicios de `scripts/core` (`ShoulderService`, `BuffService`, `SneakWatcher`, `Helper`, `HelperRegistry`); cada helper es una clase en `scripts/helpers` que extiende `HelperType`.
- `Little_Helpers_R`: resource pack (modelo vanilla del frog escalado 0.6, textura teal, sonidos, textos).

## Probar
```powershell
.\deploy.ps1
```
Después en Minecraft: crear o abrir un mundo, activar ambos packs en Behavior Packs / Resource Packs (dentro del mundo), y en Experimentos no hace falta nada: el script usa la API estable `@minecraft/server` 2.0.0.
