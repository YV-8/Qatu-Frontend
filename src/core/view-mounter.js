export function createViewMounter() {
    let disposeCurrent = null;

    function clear() {
        if (typeof disposeCurrent === 'function') disposeCurrent();
        disposeCurrent = null;
    }

    function mount(render) {
        clear();
        const root = document.createElement('div');
        disposeCurrent = render(root) ?? null;
        return root;
    }

    return { mount, clear };
}