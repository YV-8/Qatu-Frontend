import { createAdminPage, createErrorBanner } from './admin-layout.js';
import { ADMIN_DASHBOARD_STATUS } from '../../viewmodels/admin-dashboard-vm.js';

/**
 * Admin dashboard view (FE-US-20, S4): metric cards for buyers, sellers,
 * products and clients from GET /dashboard/stats.
 */
export function renderAdminDashboard(root, vm) {
    const { page, body } = createAdminPage({
        title: 'Dashboard',
        intro: 'Key figures of the marketplace at a glance.',
        activeTab: 'dashboard',
    });
    root.replaceChildren(page);

    function renderLoading() {
        const grid = document.createElement('div');
        grid.className = 'admin__metrics';
        grid.setAttribute('aria-hidden', 'true');
        for (let index = 0; index < 4; index += 1) {
            const card = document.createElement('div');
            card.className = 'admin__skeleton-card';
            grid.append(card);
        }
        const status = document.createElement('span');
        status.className = 'admin__sr-only';
        status.textContent = 'Loading metrics…';
        body.replaceChildren(grid, status);
    }

    function renderError(message) {
        body.replaceChildren(createErrorBanner(message, vm.retry));
    }

    function renderMetrics(metrics) {
        const grid = document.createElement('div');
        grid.className = 'admin__metrics';
        grid.setAttribute('aria-label', 'Marketplace metrics');
        metrics.forEach((metric) => {
            const card = document.createElement('article');
            card.className = 'admin__metric';

            const label = document.createElement('p');
            label.textContent = metric.label;

            const value = document.createElement('strong');
            value.textContent = String(metric.value);

            card.append(label, value);
            grid.append(card);
        });
        body.replaceChildren(grid);
    }

    function render(state) {
        switch (state.status) {
            case ADMIN_DASHBOARD_STATUS.LOADING:
                renderLoading();
                break;
            case ADMIN_DASHBOARD_STATUS.ERROR:
                renderError(state.error);
                break;
            default:
                renderMetrics(state.metrics);
        }
    }

    render(vm.state.value);
    return vm.state.subscribe(render);
}
