# Badge

Etiqueta de estado reutilizable para mostrar disponibilidad del producto.

## Uso

```js
import { createBadge, createAvailabilityBadge, BADGE_TONES } from '../../components/badge/badge.js';

const badge = createBadge('Agotado', BADGE_TONES.DANGER);
// o derivado del contrato:
const availability = createAvailabilityBadge(product); // null si no hay `stock`
```

## Reglas

- Tono `success` → "Disponible" (stock > 0).
- Tono `danger` → "Agotado" (stock = 0).
- Sin `stock` en la respuesta del contrato **no se muestra badge** (nunca se inventa disponibilidad).
- Variante `badge--detail` agranda la etiqueta para la pantalla de detalle.

Usado por `views/product-detail` (FE-US-13).
