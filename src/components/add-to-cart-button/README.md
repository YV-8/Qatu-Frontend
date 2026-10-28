# Add to cart button

Pill-less rose-brown button with a cart icon. Custom element: `<qatu-add-to-cart>`.

## Behavior

- Shows a cart icon and the text `Add to cart`.
- When the parent calls `showAdded()`, it shows `Added` with a check for 1.5 seconds.
- When disabled (for example, out of stock) it turns grey and cannot be clicked.

## API

| Name | Kind | Description |
|---|---|---|
| `disabled` | attribute / property | Disables the button. |
| `showAdded()` | method | Shows the "Added" feedback briefly. |
| `add-to-cart` | event | Fired on click. It has no detail: the parent already knows which product it belongs to. |

## Usage

```js
const button = document.createElement('qatu-add-to-cart');
button.disabled = product.stock === 0;
button.addEventListener('add-to-cart', () => {
  if (onAddToCart(product) !== false) button.showAdded();
});
```

## Styling

Own CSS in `add-to-cart-button.css`, reset from `styles/shadow-base.js`.
Colors come from `--color-cart` and `--color-cart-hover` in `styles/main.css`.

## Accessibility

Native `<button>`, with an `aria-live="polite"` text so the "Added" message is announced.