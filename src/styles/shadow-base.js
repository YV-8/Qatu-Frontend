import shadowBaseCss from './shadow-base.css?inline';

export const shadowBaseSheet = new CSSStyleSheet();
shadowBaseSheet.replaceSync(shadowBaseCss);