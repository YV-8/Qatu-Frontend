import sidebarCss from './sidebar.css?inline';

const sidebarStyleSheet = new CSSStyleSheet();
sidebarStyleSheet.replaceSync(sidebarCss);

class QatuSidebar extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });

    const sidebar = document.createElement('aside');
    sidebar.setAttribute('aria-label', 'Sidebar');

    const textexample = document.createElement('span');
    textexample.textContent = 'sidebar';
    sidebar.appendChild(textexample);

    this.shadowRoot.adoptedStyleSheets = [sidebarStyleSheet];
    this.shadowRoot.append(sidebar);
  }
}

customElements.define('qatu-sidebar', QatuSidebar);
