import '../components/navbar/navbar.js';
import '../components/sidebar/sidebar.js';
import { createNavbarVm } from '../viewmodels/navbar-vm.js';
import { createSidebarVm } from '../viewmodels/sidebar-vm.js';
import { authModel } from '../models/auth-model.js';
import { USER_ROLES } from '../config/roles.js';

export function createShell(app, { badges = {}, navigate } = {}) {
    const navbar = document.createElement('qatu-navbar');
    const sidebar = document.createElement('qatu-sidebar');

    const outlet = document.createElement('div');
    outlet.className = 'app-content';

    const layout = document.createElement('div');
    layout.className = 'app-layout';
    layout.append(sidebar, outlet);

    app.replaceChildren(navbar, layout);

    // View <-> ViewModel
    const navbarVm = createNavbarVm();
    const updateAccount = (account) => {
        document.documentElement.dataset.role = account.role ?? USER_ROLES.BUYER;
        navbar.account = account;
    };
    updateAccount(navbarVm.state.value);
    navbarVm.state.subscribe(updateAccount);

    navbar.addEventListener('profile', () => {
        navigate?.('/profile');
    });

    navbar.addEventListener('logout', async () => {
        await authModel.signOut();
        navigate?.('/', { replace: true });
    });

    const sidebarVm = createSidebarVm({ badges });
    sidebar.items = sidebarVm.state.value.items;
    sidebarVm.state.subscribe(({ items }) => {
        sidebar.items = items;
    });

    window.addEventListener('route:changed', (event) => {
        sidebarVm.setPath(event.detail);
    });
    sidebarVm.setPath(window.location.pathname);

    return { outlet };
}
// document.addEventListener('search-change', (event) => {
//   const { value } = event.detail;                       // already validated
//   const onCatalog = ['/', '/products'].includes(window.location.pathname);
//   if (onCatalog || !value) return;
//   navigate(`/?q=${encodeURIComponent(value)}`);
// });