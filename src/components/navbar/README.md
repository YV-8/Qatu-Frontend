# Navbar

Top bar of the app. It is a custom element (`<qatu-navbar>`) with its own Shadow DOM and CSS.

## What it shows

- **Left:** the logo slot. Its height never exceeds `--header-height` (71px).
- **Right:** **Log in**, **Sign up** and the profile button.
- **Visitor:** Log in and Sign up are visible; the profile button is disabled.
- **Logged in:** Log in and Sign up are hidden; the profile button is enabled.

## API

| Property | Type | Description |
|---|---|---|
| `account` | `{ isAuthenticated: boolean, userName: string \| null }` | Sets what the navbar shows. |

The navbar has no events. Its links are normal `<a href>` elements; the router handles the clicks, so the page does not reload.

## Usage

```js
const navbar = document.createElement('qatu-navbar');
navbar.account = { isAuthenticated: false, userName: null };
```

## MVVM

| Layer | File | Role |
|---|---|---|
| View | `components/navbar/navbar.js` | Only draws. It never imports the session. |
| ViewModel | `viewmodels/navbar-vm.js` | Turns `session.user` into `account`. |
| Wiring | `app/shell.js` | Connects the ViewModel to the component. |

## Styling

- Own CSS in `navbar.css`, loaded with `?inline`.
- The reset comes from `styles/shadow-base.js`.
- Colors, spacing and sizes come from the tokens in `styles/main.css` (`--color-*`, `--space-*`, `--header-height`).

## Responsive

- `max-width: 640px`: smaller side padding, logo width adjusts to its content.
- `max-width: 480px`: compact buttons.

## Accessibility

- `<header>` with `aria-label="Navigation bar"`.
- The profile button uses the native `disabled` state and a `title` explaining why.
- The logo link has an `aria-label`.