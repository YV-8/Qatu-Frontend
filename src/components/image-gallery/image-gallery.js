import './image-gallery.css';

/**
 * Galería de imágenes del producto (FE-US-13).
 *
 * Muestra la imagen principal y, cuando hay más de una, una fila de
 * miniaturas conmutables. Con una sola imagen queda la principal; sin
 * imágenes, un placeholder local (nunca URLs externas inventadas).
 *
 * @param {string[]} images URLs de imágenes en orden.
 * @param {string} altBase Texto alternativo base (nombre del producto).
 * @returns {HTMLElement} Contenedor <figure class="image-gallery">.
 */
export function createImageGallery(images, altBase) {
  const list = Array.isArray(images) ? images.filter(Boolean) : [];
  const figure = document.createElement('figure');
  figure.className = 'image-gallery';

  const main = document.createElement('img');
  main.className = 'image-gallery__main';
  main.alt = altBase ? `Imagen de ${altBase}` : 'Imagen del producto';

  if (list.length === 0) {
    // Placeholder local (SVG data-uri) cuando el contrato no envía foto.
    main.src =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">' +
          '<rect width="100%" height="100%" fill="#f3f4f6"/>' +
          '<text x="50%" y="50%" font-family="sans-serif" font-size="28" ' +
          'fill="#6b7280" text-anchor="middle" dominant-baseline="middle">' +
          'Sin imagen disponible</text></svg>'
      );
    figure.append(main);
    return figure;
  }

  main.src = list[0];
  figure.append(main);

  if (list.length > 1) {
    const thumbs = document.createElement('div');
    thumbs.className = 'image-gallery__thumbs';
    thumbs.setAttribute('role', 'list');

    list.forEach((src, index) => {
      const thumb = document.createElement('button');
      thumb.type = 'button';
      thumb.className = 'image-gallery__thumb';
      thumb.setAttribute('role', 'listitem');
      thumb.setAttribute('aria-label', `Ver imagen ${index + 1} de ${list.length}`);
      const thumbImg = document.createElement('img');
      thumbImg.src = src;
      thumbImg.alt = '';
      thumb.append(thumbImg);
      if (index === 0) thumb.classList.add('is-active');
      thumb.addEventListener('click', () => {
        main.src = src;
        main.alt = altBase ? `Imagen ${index + 1} de ${altBase}` : 'Imagen del producto';
        thumbs.querySelectorAll('.image-gallery__thumb').forEach((t) => t.classList.remove('is-active'));
        thumb.classList.add('is-active');
      });
      thumbs.append(thumb);
    });

    figure.append(thumbs);
  }

  return figure;
}
