# Little Helpers

Addon de Minecraft Bedrock: dragones que nacen de huevos en una incubadora, crecen y se suben a tus hombros para darte un efecto.

## Cómo se juega

1. **Conseguir un huevo**: los nidos de dragón aparecen, raros, en montañas y badlands. Al romper el nido cae el huevo. El nido no se craftea.
2. **Armar la incubadora** en la mesa de crafteo:

   ```text
   I . I      I = lingote de hierro
   I H I      H = fardo de heno
   I C I      C = fogata
   ```

3. **Incubar**: usar el huevo sobre la incubadora y poner calor debajo (fogata encendida, fuego, lava o magma). El huevo se bambolea, se agrieta en tres etapas y eclosiona solo. Sin calor se detiene pero no pierde el progreso. Pegarle al huevo lo devuelve como ítem y reinicia el progreso.
4. **Domar al bebé**: con manzana dorada, 1 de cada 3 intentos. Sin domar se queda cerca de donde nació. Domado te sigue, y con clic se sienta o se para.
5. **Esperar a que crezca**: crece solo con el tiempo. Una manzana dorada a un bebé domado y sano adelanta un 10 % de lo que falta; si está herido, lo cura.
6. **Subirlo al hombro**: agachado + clic sobre un adulto propio. Máximo dos. Mantener agachado 1,5 s los baja a todos.

## Dragones

| Dragón | Efecto en el hombro | Vida (bebé / adulto) |
|---|---|---|
| Fuego (`sag:fire_dragon`) | Resistencia al fuego | 10 / 20 |

Es inmune al fuego y a las caídas. Dos del mismo tipo en los hombros suben el efecto un nivel.

## Tiempos

Están en `src/config.ts`, hoy con valores de debug:

| Valor | Debug | Real |
|---|---|---|
| `INCUBATION_TICKS` | 600 (30 s) | 6000 (5 min) |
| `GROW_TICKS` | 1200 (1 min) | 24000 (20 min) |

## Carpetas

- `Little_Helpers_BP`: behavior pack. Ítems, bloques, entidades, recetas, loot, generación de nidos y el script compilado `scripts/main.js` (generado, no se edita a mano).
- `Little_Helpers_RP`: resource pack. Modelos, texturas, animaciones, sonidos y textos.
- `src/`: código fuente en TypeScript.
  - `incubation.ts`: huevo en la incubadora, calor, etapas y eclosión.
  - `growth.ts`: crecimiento del bebé y manzana dorada.
  - `addon.ts` y `helpers.ts`: hombro, efectos y bajar con sneak.
  - `config.ts`: números ajustables.

## Desarrollo

Requiere Node 22+. Primera vez:

```powershell
npm install
```

Compilar y copiar ambos packs a la carpeta de desarrollo de Minecraft:

```powershell
.\deploy.ps1
```

`npm run dev` deja un watcher que recompila y copia en cada guardado. En el juego: `/reload` si cambió el script; salir y volver a entrar al mundo si cambió JSON o el resource pack.

Para probar: activar ambos packs en el mundo. No hace falta ningún experimento; el script usa la API estable `@minecraft/server` 2.11.0 (Minecraft 1.26.60+).
