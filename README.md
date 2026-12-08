# La Esquina del Broaster

Carta digital en Astro. El catálogo se genera como HTML estático y el pedido se prepara en una isla de React que abre WhatsApp.

## Vista previa de la compilación

Si acabas de clonar el repositorio, instala las dependencias y ejecuta `npm run build` para generar `dist/`. Desde la carpeta del proyecto, ejecuta `python3 -m http.server 4321 --bind 127.0.0.1 --directory dist` y abre [la carta en tu navegador](http://127.0.0.1:4321/).

## Desarrollo

Usa Node.js 22.23.4 o posterior e instala las dependencias con `npm ci`. En un disco externo exFAT, usa `npm ci --no-bin-links`. Ejecuta `npm run dev` para editar, `npm run check` para comprobar los tipos y `npm run build` para regenerar `dist/`.

Los platos y los precios están en `src/data/catalog.ts`. Las categorías y las opciones de personalización están en `src/data/menu.ts`. Los datos del local están en `src/data/business.ts`.
