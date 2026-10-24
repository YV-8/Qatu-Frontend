# Search box

Text box with a magnifier icon. Custom element: `<qatu-search-box>`.

## Behavior

- Shows the placeholder `Search products...` until the user writes.
- Waits 250 ms after the last key before announcing the change (avoids searching on every keystroke).
- Pressing **Enter** announces the change immediately.

## API

| Name | Kind | Description |
|---|---|---|
| `placeholder` | attribute | Text shown when empty. Default: `Search products...`. |
| `value` | property | Reads or sets the text. |
| `search-change` | event | Fired with `event.detail.value` (the trimmed text). |

## Usage

```js
const search = document.createElement('qatu-search-box');
search.addEventListener('search-change', (event) => {
  console.log(event.detail.value);
});
```

## Styling

Own CSS in `search-box.css`, reset from `styles/shadow-base.js`, colors from the tokens in `main.css`.

## Accessibility

The input has `aria-label="Search products"`. The icon is decorative (`aria-hidden`).