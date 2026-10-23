# Componente Product Card

Tarjeta de producto del catálogo (FE-US-12): nombre, precio con moneda,
categoría y estado de disponibilidad, con enlace al detalle del producto.

## Archivos

| Archivo | Contenido |
|---|---|
| `product-card.js` | Fábrica `createProductCard(product)` + helper `formatPrice` |
| `product-card.css` | Estilos con los tokens semánticos de `styles/main.css` |

## API

| Función | Descripción |
|---|---|
| `createProductCard(product)` | Devuelve un `<article class="product-card">` a partir de un producto del contrato. |
| `formatPrice(price, currency?)` | Formatea el precio como moneda (`es-AR`, USD por defecto). |

## Decisiones y pendientes

- **Disponibilidad**: se deriva de `stock` (contrato: `stock: integer`).
  `0` → badge "Agotado"; `> 0` → "Disponible"; sin `stock` en la
  respuesta → sin badge (no se inventa disponibilidad).
- **Moneda**: el contrato expone `price: number` sin currency; se usa
  `USD` como constante `DEFAULT_CURRENCY` hasta que el backend lo informe.
- Todo el texto de usuario se asigna con `textContent` (protección XSS).
