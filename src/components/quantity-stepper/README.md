# Quantity stepper

Number selector with minus and plus buttons. Custom element: `<qatu-quantity-stepper>`.

## Behavior

- Starts at 1. The minus button is disabled at `min`, the plus button at `max`.
- The value is always kept between `min` and `max`.

## API

| Name | Kind | Description |
|---|---|---|
| `min` | attribute | Lowest allowed value. Default: `1`. |
| `max` | attribute | Highest allowed value (for example, the product stock). No limit if missing. |
| `value` | property | Reads or sets the current quantity. |
| `quantity-change` | event | Fired when the user changes the value. `event.detail.value` has the new number. |

## Usage

```js
const stepper = document.createElement('qatu-quantity-stepper');
stepper.setAttribute('max', String(product.stock));
stepper.addEventListener('quantity-change', (event) => console.log(event.detail.value));
```

## Styling

Own CSS in `quantity-stepper.css`, reset from `styles/shadow-base.js`, colors from the tokens in `main.css`.

## Accessibility

The group is labeled "Quantity", each button has its own `aria-label`, and the number is announced with `aria-live="polite"`.