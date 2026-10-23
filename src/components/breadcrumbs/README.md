# Breadcrumbs

Miga de pan navegable para ubicar al usuario dentro del sitio.

## Uso

```js
import { createBreadcrumbs } from '../../components/breadcrumbs/breadcrumbs.js';

const nav = createBreadcrumbs([
  { label: 'Inicio', href: '/' },
  { label: 'Audio', href: '/' },
  { label: 'Auriculares Bluetooth', current: true },
]);
```

## Reglas

- El último ítem se marca `aria-current="page"` y no es enlace.
- Los enlaces son internos: el router (`core/router.js`) los intercepta.
- `<nav aria-label="Miga de pan">` + `<ol>` para lectores de pantalla.
- Separadores `/` ocultos con `aria-hidden`.

Usado por `views/product-detail` (FE-US-13).
