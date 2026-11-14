export class Router {
	constructor(routes, outlet, { authorize, clearView } = {}) {
		this.routes = routes;
		this.outlet = outlet;
		this.authorize = authorize;
		this.clearView = clearView;
		this.handleClick = this.handleClick.bind(this);
		this.handlePopState = this.handlePopState.bind(this);
	}

	start() {
		document.addEventListener('click', this.handleClick);
		window.addEventListener('popstate', this.handlePopState);
		this.render();
	}

	navigate(url) {
		const destination = new URL(url, window.location.origin);
		const path = `${destination.pathname}${destination.search}${destination.hash}`;
		window.history.pushState({ path }, '', path);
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

		for (const [pattern, handler] of Object.entries(this.routes)) {
			if (pattern === '*') continue;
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

			if (matches) return { handler, params, pattern };
		}

		return null;
	}

	render() {
		const matched = this.match(window.location.pathname);
		const redirectTo = this.authorize?.(matched?.pattern);
		if (redirectTo) {
			this.clearView?.();
			this.outlet.replaceChildren();
			window.history.replaceState({ path: redirectTo }, '', redirectTo);
			this.render();
			return;
		}

		const handler = matched?.handler ?? this.routes['*'];
		if (!handler) return;

		const query = Object.fromEntries(new URLSearchParams(window.location.search));
		this.outlet.replaceChildren(handler({ params: matched?.params ?? {}, query }));
		window.dispatchEvent(new CustomEvent('route:changed', { detail: window.location.pathname }));
	}
}
