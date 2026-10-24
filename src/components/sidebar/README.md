# Sidebar

Main navigation. It is a custom element (`<qatu-sidebar>`) with its own Shadow DOM and CSS.

## What it shows

- One entry per section: Dashboard, My cart, Chat, Notifications, Statistics, Purchase history.
- **Visitor:** only public entries are links. The rest appear locked, with a tooltip.
- **Active entry:** highlighted and marked with `aria-current="page"`.
- **Badge:** a small number on entries that have one (cart, notifications).

## API

| Property | Type | Description |
|---|---|---|
| `items` | `Array<Item>` | The entries to draw. Setting it redraws the sidebar. |

Each `Item`:

| Field | Type | Meaning |
|---|---|---|
| `id` | string | Internal name. Also picks the icon from `icons.js`. |
| `label` | string | Visible text. |
| `href` | string | Destination route. |
| `locked` | boolean | `true` when the user must log in first. |
| `active` | boolean | `true` for the current page. |
| `badge` | number | Number to show. `0` hides the badge. |

The sidebar has no events. The router handles link clicks.

## Usage

```js
const sidebar = document.createElement('qatu-sidebar');
sidebar.items = [
  { id: 'dashboard', label: 'Dashboard', href: '/', locked: false, active: true, badge: 0 },
];
```

## MVVM

| Layer | File | Role |
|---|---|---|
| Data | `config/navigation.js` | The list of menu entries. |
| ViewModel | `viewmodels/sidebar-vm.js` | Decides `locked`, `active` and `badge` for each entry. |
| View | `components/sidebar/sidebar.js` | Only draws the items it receives. |
| Wiring | `app/shell.js` | Connects both, and passes the current route with `setPath`. |

To add a section: add an entry to `config/navigation.js`, add its icon to `icons.js`, and add its route in `app/routes.js`.

## Styling

- Own CSS in `sidebar.css`, loaded with `?inline`. The reset comes from `styles/shadow-base.js`.
- Panel with rounded right corners; it stays in place while the page scrolls.

## Responsive

- Desktop: 240px column with icon and text.
- `max-width: 640px`: 64px column with icons only. The text stays available to screen readers and each icon has a tooltip. The width must match `.app-layout` in `main.css`.

## Accessibility

- `<nav aria-label="Main menu">`.
- Locked entries use `aria-disabled="true"` and are not links.
- Hidden text is kept for screen readers on mobile.