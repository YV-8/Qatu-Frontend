# Image Gallery

Galería de imágenes de un producto: imagen principal y, cuando hay más de
una, miniaturas conmutables.

## Uso

```js
import { createImageGallery } from '../../components/image-gallery/image-gallery.js';

const gallery = createImageGallery(product.photos, product.name);
```

## Reglas

- **1 imagen** (caso actual del contrato: `photo` único) → solo imagen principal.
- **N imágenes** → principal + miniaturas con botones accesibles
  (`aria-label` "Ver imagen X de N") y estado activo.
- **Sin imágenes** → placeholder local (SVG data-URI). Nunca URLs externas
  inventadas; si el backend aún no envía fotos, se muestra "Sin imagen disponible".

El contrato actual expone `photo` (URI única). Si algún día llega un array
`images`, el componente lo soporta sin cambios (ver `imagesOf` en
`viewmodels/product-detail-vm.js`).

Usado por `views/product-detail` (FE-US-13).
