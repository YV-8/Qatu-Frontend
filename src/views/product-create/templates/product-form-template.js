/**
 * Piezas de presentación compartidas por los formularios de producto.
 *
 * No contienen reglas de negocio ni acceden a modelos: las pantallas de crear
 * y editar pueden componer el mismo template y conectar su propio ViewModel.
 */
export function createProductFormField(label, name, control, help = '') {
  const wrapper = document.createElement('div');
  wrapper.className = 'product-edit__field';
  const fieldLabel = document.createElement('label');
  fieldLabel.htmlFor = name;
  fieldLabel.textContent = label;
  if (help) {
    const hint = document.createElement('span');
    hint.className = 'product-edit__hint';
    hint.textContent = help;
    fieldLabel.append(hint);
  }
  control.id = name;
  control.name = name;
  control.setAttribute('aria-describedby', `${name}-error`);
  wrapper.append(fieldLabel, control, createProductFieldError(name));
  return wrapper;
}

export function createProductFieldError(field) {
  const message = document.createElement('p');
  message.className = 'product-edit__field-error';
  message.dataset.errorFor = field;
  message.id = `${field}-error`;
  return message;
}

export function createProductInput(type, value, options = {}) {
  const control = document.createElement('input');
  control.type = type;
  control.value = value;
  Object.entries(options).forEach(([key, item]) => control.setAttribute(key, item));
  return control;
}

export function createProductSection(step, title, description) {
  const section = document.createElement('section');
  section.className = 'product-edit__card';
  const heading = document.createElement('div');
  heading.className = 'product-edit__section-heading';
  const number = document.createElement('span');
  number.textContent = String(step);
  const copy = document.createElement('div');
  const headingTitle = document.createElement('h2');
  headingTitle.textContent = title;
  const text = document.createElement('p');
  text.textContent = description;
  copy.append(headingTitle, text);
  heading.append(number, copy);
  section.append(heading);
  return section;
}
