# Portfolio · Nicoló Foglino

Portfolio personal publicado en **https://nicofog99.github.io**.

En lugar de una lista de proyectos, la página muestra un **mapa interactivo** de lo que he construido y de cómo se conecta entre sí. Cada nodo indica **en directo** si el servicio está funcionando, gracias a los datos de mi monitor [API Status](https://github.com/NicoFog99/api-status).

## Cómo funciona

```
este portfolio ──lee──► API Status (FastAPI) ──lee──► PostgreSQL (Neon) ◄──guarda── GitHub Actions (cada hora)
```

- **El mapa se genera a partir de datos.** Los nodos y las conexiones están en `src/datos/proyectos.js`. El código solo sabe *cómo* dibujarlos: añadir un proyecto es añadir un objeto al array.
- **SVG y JavaScript, sin librerías.** Las esferas de alambre que giran, las conexiones que se dibujan solas y los puntos que viajan por ellas están hechos con elementos SVG, CSS y `requestAnimationFrame`.
- **Estado en directo.** Al cargar, la página pide el estado a API Status y colorea cada nodo: verde si funciona, naranja si alguna API del catálogo falla y rojo si el servicio está caído. Si la API no responde, el mapa se sigue viendo y se indica que no se ha podido comprobar.
- **Tests y despliegue automático.** Cada `push` a `main` lanza un workflow de GitHub Actions que ejecuta los tests, construye la web con Vite y la publica en GitHub Pages. Si un test falla, no se publica nada.

## Accesibilidad

- Los proyectos del mapa se pueden abrir con el teclado (Tab y Enter) y el panel se cierra con Escape.
- Respeta la preferencia del sistema de reducir el movimiento: sin animaciones ni elementos en movimiento.
- Contraste suficiente entre texto y fondo, foco visible y etiquetas para lectores de pantalla en los iconos.

## Estructura

```
src/
├── main.js            punto de entrada: animaciones de scroll, cabecera, email y carga del estado
├── mapa.js            dibujo del mapa, interacción y estado de los nodos
├── estado.js          petición a API Status
├── style.css          estilos (variables, secciones, móvil y movimiento reducido)
└── datos/
    ├── proyectos.js       nodos y conexiones del mapa
    └── proyectos.test.js  tests de integridad de los datos
```

## Ejecutar en local

Requiere Node.js 20.19 o superior.

```bash
npm install
npm run dev      # servidor de desarrollo en http://localhost:5173
npm test         # tests con Vitest
npm run build    # versión de producción en dist/
```

## Tecnologías

JavaScript · SVG · CSS · Vite · Vitest · GitHub Actions · GitHub Pages
