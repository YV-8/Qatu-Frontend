export class Router {
	constructor(routes, outlet, { guard } = {}) {
		this.routes = routes;
		this.outlet = outlet;
		// Optional policy hook: receives { meta, path } and returns a redirect
		// path (e.g. '/login') or null to allow the render.
		this.guard = guard;
	}
		this.handleClick = this.handleClick.bind(this);
		this.handlePopState = this.handlePopState.bind(this);
	}

	start() {
		document.addEventListener('click', this.handleClick);
		window.addEventListener('popstate', this.handlePopState);
		this.render();
	}

	navigate(url, { replace = false } = {}) {
		const destination = new URL(url, window.location.origin);
		const path = `${destination.pathname}${destination.search}${destination.hash}`;
		const method = replace ? 'replaceState' : 'pushState';
		window.history[method]({ path }, '', path);
		this.render();
	}

	handleClick(event) {
		if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return;
		}

		const link = event.composedPath().find((element) => element instanceof HTMLAnchorElement);
		if (!link || link.target && link.target !== '_self' || link.hasAttribute('download')) return;

		const destination = new URL(link.href);
		if (destination.origin !== window.location.origin) return;

		event.preventDefault();
		this.navigate(destination.href);
	}

	handlePopState() {
		this.render();
	}

	match(pathname) {
		const segments = pathname.split('/').filter(Boolean);

		for (const [pattern, entry] of Object.entries(this.routes)) {
			if (pattern === '*') continue;
			// A route is either a handler function or { handler, meta }.
			const handler = typeof entry === 'function' ? entry : entry?.handler;
			const meta = typeof entry === 'function' ? null : (entry?.meta ?? null);
			if (typeof handler !== 'function') continue;

			const patternSegments = pattern.split('/').filter(Boolean);
			if (patternSegments.length !== segments.length) continue;

			const params = {};
			const matches = patternSegments.every((patternSegment, index) => {
				if (!patternSegment.startsWith(':')) return patternSegment === segments[index];
				try {
					params[patternSegment.slice(1)] = decodeURIComponent(segments[index]);
					return true;
				} catch {
					return false;
				}
			});

			if (matches) return { handler, params, meta };
		}

		return null;
	}

	render() {
		const matched = this.match(window.location.pathname);
		const handler = matched?.handler ?? this.routes['*'];
		if (!handler) return;

		if (this.guard) {
			const redirect = this.guard({
				meta: matched?.meta ?? null,
				path: window.location.pathname,
			});
			// replaceState: a blocked URL must not stay in the history stack.
			if (redirect && redirect !== window.location.pathname) {
				this.navigate(redirect, { replace: true });
				return;
			}
		}

		const query = Object.fromEntries(new URLSearchParams(window.location.search));
		this.outlet.replaceChildren(handler({ params: matched?.params ?? {}, query }));
		window.dispatchEvent(new CustomEvent('route:changed', { detail: window.location.pathname }));
	}
}
