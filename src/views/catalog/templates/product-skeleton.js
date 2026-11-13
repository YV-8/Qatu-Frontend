import skeletonCss from './product-skeleton.css?inline';
import { shadowBaseSheet } from '../../../styles/shadow-base.js';

const skeletonStyleSheet = new CSSStyleSheet();
skeletonStyleSheet.replaceSync(skeletonCss);

// Fixed template (no user data), so innerHTML is safe here.
// aria-hidden: the placeholder is decoration; the grid announces "loading".
const TEMPLATE = `
  <div class="card" aria-hidden="true">
    <div class="block image"></div>
    <div class="block line title"></div>
    <div class="block line"></div>
    <div class="block line short"></div>
    <div class="block line price"></div>
  </div>`;

/**
 * <qatu-product-skeleton>: placeholder card shown while products load.
 * It mirrors the product card layout so the grid does not jump when
 * the real cards replace it.
 */
class QatuProductSkeleton extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, skeletonStyleSheet];
        this.shadowRoot.innerHTML = TEMPLATE;
    }
}

if (!customElements.get('qatu-product-skeleton')) {
    customElements.define('qatu-product-skeleton', QatuProductSkeleton);
}