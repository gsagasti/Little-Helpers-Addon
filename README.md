# Little Helpers

Addon de Minecraft Bedrock: dragones que nacen de huevos en una incubadora, crecen y se suben a tus hombros (máximo 2) para darte un efecto.

## Estado
En construcción, por etapas:

1. ~~Sacar los helpers de prueba (Froggy, Foxy, Batty).~~
2. ~~Ítem huevo e incubadora.~~
3. ~~Entidad huevo: se incuba con calor, se bambolea, se agrieta y eclosiona.~~
4. ~~Dragón bebé: se doma con manzana dorada, te sigue y se sienta.~~
5. Crecimiento a adulto: resistencia al fuego y hombro (se encoge al subir).
6. Nidos raros en el mundo.
7. Terminaciones y más elementos.

## Qué hay hoy
- `sag:fire_dragon_egg`: huevo de dragón de fuego (ítem, por ahora solo desde creativo o `/give`). Se usa sobre la incubadora; con una fogata encendida, fuego, lava o magma debajo se incuba y nace el dragón. Pegarle al huevo lo devuelve como ítem.
- `sag:fire_dragon`: dragón de fuego bebé. Se doma con manzana dorada (1 de cada 3 intentos), te sigue y se sienta con clic.
- `sag:incubator`: incubadora. Receta en mesa de crafteo:

  ```
  I . I      I = lingote de hierro
  I H I      H = fardo de heno
  I C I      C = fogata
  ```

## Carpetas
- `Little_Helpers_BP`: behavior pack (ítems, bloques, recetas y el script compilado `scripts/main.js`, generado, no se edita a mano).
- `src/`: código fuente en TypeScript. `main.ts` arranca `LittleHelpersAddon` (`addon.ts`), que maneja hombro, buffs y sneak. `helpers.ts` tiene `HelperType` y `Helper`. Los números ajustables están en `config.ts`.
- `Little_Helpers_RP`: resource pack (modelos, texturas, textos).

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
Después en Minecraft: crear o abrir un mundo y activar ambos packs en Behavior Packs / Resource Packs. No hace falta ningún experimento: el script usa la API estable `@minecraft/server` 2.11.0 (Minecraft 1.26.60+).
