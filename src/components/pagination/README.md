# Componente Pagination

Control de paginación del catálogo (FE-US-12): Anterior/Siguiente con
ventana de páginas, estado actual y saltos "…".

## Archivos

| Archivo | Contenido |
|---|---|
| `pagination.js` | Fábrica `createPagination({ meta, onPageChange })` |
| `pagination.css` | Estilos con los tokens semánticos de `styles/main.css` |

## API

| Función | Descripción |
|---|---|
| `createPagination({ meta, onPageChange })` | Crea el `<nav aria-label="Paginación">`. Recibe `{ page, totalPages }` y el callback al elegir página. Devuelve el elemento oculto (`hidden`) si solo hay una página. |

## Comportamiento

- Página actual marcada con `aria-current="page"`.
- Anterior/Siguiente deshabilitados en los extremos (`disabled`).
- Hasta 7 páginas: se muestran todas; si hay más, ventana de 5 alrededor
  de la actual con "…" en los extremos.
- Sin dependencias ni framework; texto asignado con `textContent`.
