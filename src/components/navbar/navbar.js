import navbarCss from './navbar.css?inline';

const navbarStyleSheet = new CSSStyleSheet();
navbarStyleSheet.replaceSync(navbarCss);

class QatuNavbar extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });

    const header = document.createElement('header');
    header.setAttribute('aria-label', 'Navigation bar');

    const textexample = document.createElement('span');
    textexample.textContent = 'navbar';
    header.appendChild(textexample);

    this.shadowRoot.adoptedStyleSheets = [navbarStyleSheet];
    this.shadowRoot.append(header);
  }
}

customElements.define('qatu-navbar', QatuNavbar);
