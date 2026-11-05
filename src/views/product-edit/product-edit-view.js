import './product-edit-view.css';
import {
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_PRICE,
  MIN_PRODUCT_PRICE,
  MIN_PRODUCT_STOCK,
  PRODUCT_EDIT_STATUS,
} from '../../viewmodels/product-edit-vm.js';
import {
  createProductFieldError,
  createProductFormField,
  createProductInput,
  createProductSection,
} from '../../components/product-form/product-form-template.js';

const icon = (path, size = 20) => `
  <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

const icons = {
  arrow: icon('<path d="m15 18-6-6 6-6"/>'),
  image: icon('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>', 28),
  upload: icon('<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'),
  trash: icon('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>'),
  moveLeft: icon('<path d="m15 18-6-6 6-6"/>', 22),
  moveRight: icon('<path d="m9 18 6-6-6-6"/>', 22),
};

export function renderProductEdit(root, vm, { onDone } = {}) {
  const page = document.createElement('main');
  page.className = 'product-edit';
  root.replaceChildren(page);

  let form = null;
  let fileInput = null;
  let dialogOpen = false;

  function renderLoading() {
    page.innerHTML = `
      <div class="product-edit__loading" aria-live="polite">
        <span></span><span></span><span></span><p>Loading product information…</p>
      </div>`;
  }

  function renderUnavailable(state) {
    const notFound = state.status === PRODUCT_EDIT_STATUS.NOT_FOUND;
    page.innerHTML = `
      <section class="product-edit__unavailable" role="alert">
        <h1>${notFound ? 'Product not found' : 'We could not load the product'}</h1>
        <p>${notFound ? 'This product does not exist or was deleted.' : (state.error || 'Please try again later.')}</p>
        <a href="/seller/products">Back to my products</a>
      </section>`;
    form = null;
  }

  function renderForm(state) {
    page.innerHTML = `
      <a class="product-edit__back" href="/seller/products">${icons.arrow}<span>Back to my products</span></a>
      <header class="product-edit__header">
        <div>
          <p class="product-edit__eyebrow">Seller dashboard</p>
          <h1>Edit product</h1>
          <p>Update the information your customers will see.</p>
        </div>
        <span class="product-edit__dirty" data-dirty hidden>Unsaved changes</span>
      </header>
      <div class="product-edit__alert" data-alert role="alert" hidden></div>`;

    form = document.createElement('form');
    form.className = 'product-edit__form';
    form.noValidate = true;

    const main = document.createElement('div');
    main.className = 'product-edit__main';
    const basic = createProductSection(1, 'Product information', 'Describe the product clearly and completely.');

    const name = createProductInput('text', state.form.name, { maxlength: '100', autocomplete: 'off' });
    const description = document.createElement('textarea');
    description.rows = 3;
    description.maxLength = 1000;
    description.value = state.form.description;
    basic.append(
      createProductFormField('Product name', 'name', name),
      createProductFormField('Description', 'description', description, 'Explain its features and benefits.'),
    );

    const commerce = createProductSection(2, 'Price and inventory', 'Set the price, availability, and classification.');
    const row = document.createElement('div');
    row.className = 'product-edit__row';
    const priceWrap = document.createElement('div');
    priceWrap.className = 'product-edit__money';
    priceWrap.dataset.prefix = 'USD';
    const price = createProductInput('number', state.form.price, {
      min: String(MIN_PRODUCT_PRICE),
      max: String(MAX_PRODUCT_PRICE),
      step: '0.01',
      inputmode: 'decimal',
    });
    const priceField = createProductFormField(
      'Price',
      'price',
      price,
      `USD ${MIN_PRODUCT_PRICE}–${MAX_PRODUCT_PRICE.toLocaleString('en-US')}`,
    );
    price.replaceWith(priceWrap);
    priceWrap.append(price);
    const stock = createProductInput('number', state.form.stock, {
      min: String(MIN_PRODUCT_STOCK),
      step: '1',
      inputmode: 'numeric',
    });
    row.append(priceField, createProductFormField('Available stock', 'stock', stock));

    const categoryPicker = document.createElement('div');
    categoryPicker.className = 'product-edit__category-picker';
    categoryPicker.setAttribute('aria-describedby', 'categories-error');
    const selectedCategories = document.createElement('div');
    selectedCategories.className = 'product-edit__selected-categories';
    selectedCategories.dataset.selectedCategories = '';
    const categorySearch = createProductInput('search', '', {
      placeholder: 'Search and add categories…',
      autocomplete: 'off',
      'aria-label': 'Search categories',
    });
    categorySearch.className = 'product-edit__category-search';
    const categoryOptions = document.createElement('div');
    categoryOptions.className = 'product-edit__category-options';
    categoryOptions.setAttribute('role', 'group');
    categoryOptions.setAttribute('aria-label', 'Category results');
    const customCategories = state.form.categories.filter(
      (item) => !state.categoryOptions.includes(item),
    );
    [...state.categoryOptions, ...customCategories].forEach((item) => {
      const option = document.createElement('label');
      option.className = 'product-edit__category-option';
      option.dataset.search = item.toLocaleLowerCase('en-US');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = item;
      checkbox.checked = state.form.categories.includes(item);
      checkbox.addEventListener('change', () => {
        const selected = [...categoryOptions.querySelectorAll('input:checked')]
          .map((control) => control.value);
        vm.updateField('categories', selected);
      });
      const text = document.createElement('span');
      text.textContent = item;
      option.append(checkbox, text);
      categoryOptions.append(option);
    });
    categorySearch.addEventListener('input', () => {
      const query = categorySearch.value.trim().toLocaleLowerCase('en-US');
      categoryOptions.querySelectorAll('.product-edit__category-option').forEach((option) => {
        option.hidden = Boolean(query) && !option.dataset.search.includes(query);
      });
    });
    categoryPicker.append(selectedCategories, categorySearch, categoryOptions);
    const status = document.createElement('select');
    state.statusOptions.forEach(({ value, label }) => {
      status.append(new Option(label, value, false, value === state.form.status));
    });
    const statusField = createProductFormField('Product status', 'status', status);
    statusField.classList.add('product-edit__status-field');
    commerce.append(
      row,
      createProductFormField('Categories', 'categories', categoryPicker, 'Search and select all that apply.'),
    );
    const draftNotice = document.createElement('p');
    draftNotice.className = 'product-edit__draft-notice';
    draftNotice.dataset.draftNotice = '';
    draftNotice.hidden = true;
    const statusMeaning = document.createElement('p');
    statusMeaning.className = 'product-edit__status-meaning';
    statusMeaning.dataset.statusMeaning = '';

    const images = createProductSection(3, 'Images', 'The first image will be the product cover.');
    images.classList.add('product-edit__card--images');
    const imageList = document.createElement('div');
    imageList.className = 'product-edit__images';
    imageList.dataset.images = '';
    const imageCounter = document.createElement('p');
    imageCounter.className = 'product-edit__image-counter';
    imageCounter.dataset.imageCounter = '';
    images.append(imageList, imageCounter);
    fileInput = createProductInput('file', '', { accept: 'image/png,image/jpeg,image/webp', multiple: '' });
    fileInput.className = 'product-edit__file-input';
    fileInput.id = 'product-images';
    const upload = document.createElement('button');
    upload.type = 'button';
    upload.className = 'product-edit__upload';
    upload.dataset.imageUpload = '';
    upload.innerHTML = `${icons.upload}<span><strong data-upload-title>Add images</strong><small data-upload-help>PNG, JPG, or WebP · up to 5 MB per image</small></span>`;
    upload.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const files = [...fileInput.files];
      const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
      const validFiles = files.filter(
        (file) => allowedTypes.includes(file.type) && file.size <= 5 * 1024 * 1024,
      );
      const invalidCount = files.length - validFiles.length;
      const results = await Promise.all(validFiles.map((file) => new Promise((resolve) => {
        const reader = new FileReader();
        reader.addEventListener('load', () => resolve(reader.result));
        reader.addEventListener('error', () => resolve(null));
        reader.readAsDataURL(file);
      })));
      const unreadableCount = results.filter((source) => !source).length;
      const result = vm.addImages(results.filter(Boolean));
      const messages = [];
      if (result.rejected) messages.push(`Only ${MAX_PRODUCT_IMAGES} images are allowed.`);
      if (invalidCount) messages.push('Some files are not PNG, JPG, or WebP, or exceed 5 MB.');
      if (unreadableCount) messages.push('Some files could not be read.');
      vm.setImageError(messages.join(' '));
      fileInput.value = '';
    });
    images.append(upload, fileInput, createProductFieldError('images'));
    main.append(basic, commerce, images);

    const actions = document.createElement('aside');
    actions.className = 'product-edit__actions';
    actions.innerHTML = '<h2>Finish editing</h2><p>Review the information before continuing.</p>';
    const updatedAt = document.createElement('p');
    updatedAt.className = 'product-edit__updated-at';
    updatedAt.innerHTML = `${icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 16)}<span>Last updated: <time></time></span>`;
    const time = updatedAt.querySelector('time');
    time.textContent = state.formattedUpdatedAt;
    if (state.updatedAt) time.dateTime = state.updatedAt;
    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'product-edit__save';
    save.textContent = 'Save changes';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'product-edit__cancel';
    cancel.textContent = 'Cancel editing';
    cancel.addEventListener('click', vm.requestCancel);
    const cancelHelp = document.createElement('small');
    cancelHelp.dataset.cancelHelp = '';
    cancelHelp.textContent = 'Canceling will save the product as Withdrawn.';
    actions.append(updatedAt, statusField, statusMeaning, draftNotice, save, cancel, cancelHelp);
    form.append(main, actions);
    page.append(form);

    form.querySelectorAll('input[name], textarea[name], select[name]').forEach((control) => {
      const eventName = control.tagName === 'SELECT' ? 'change' : 'input';
      control.addEventListener(eventName, () => {
        if (control.name === 'name') {
          const normalizedName = control.value
            .replace(/^\s+/, '')
            .replace(/\s{2,}/g, ' ');
          if (normalizedName !== control.value) control.value = normalizedName;
        }
        vm.updateField(control.name, control.value);
      });
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      vm.requestSave();
    });
  }

  function renderSelectedCategories(state) {
    const container = page.querySelector('[data-selected-categories]');
    if (!container) return;
    const tags = state.form.categories.map((category) => {
      const tag = document.createElement('span');
      tag.className = 'product-edit__category-tag';
      const text = document.createElement('span');
      text.textContent = category;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.setAttribute('aria-label', `Remove ${category} category`);
      remove.textContent = '×';
      remove.addEventListener('click', () => {
        vm.updateField('categories', state.form.categories.filter((item) => item !== category));
      });
      tag.append(text, remove);
      return tag;
    });
    if (!tags.length) {
      const empty = document.createElement('span');
      empty.className = 'product-edit__category-placeholder';
      empty.textContent = 'No categories selected';
      container.replaceChildren(empty);
    } else {
      container.replaceChildren(...tags);
    }
    page.querySelectorAll('.product-edit__category-option input').forEach((checkbox) => {
      checkbox.checked = state.form.categories.includes(checkbox.value);
    });
  }

  function renderImages(state) {
    const container = page.querySelector('[data-images]');
    if (!container) return;
    const count = state.form.images.length;
    const limitReached = count >= MAX_PRODUCT_IMAGES;
    page.querySelector('[data-image-counter]').textContent = `${count} of ${MAX_PRODUCT_IMAGES} images`;
    const upload = page.querySelector('[data-image-upload]');
    upload.dataset.constraintDisabled = String(limitReached);
    upload.disabled = limitReached;
    upload.querySelector('[data-upload-title]').textContent = limitReached
      ? 'Image limit reached'
      : 'Add images';
    upload.querySelector('[data-upload-help]').textContent = limitReached
      ? 'Remove an image to add another one.'
      : 'PNG, JPG, or WebP · up to 5 MB per image';
    if (!state.form.images.length) {
      container.innerHTML = `<div class="product-edit__images-empty">${icons.image}<p>No images yet.</p></div>`;
      return;
    }
    const items = state.form.images.map((source, index) => {
      const item = document.createElement('figure');
      item.className = 'product-edit__image';
      const image = document.createElement('img');
      image.src = source;
      image.alt = `Product view ${index + 1}`;
      const label = document.createElement('figcaption');
      label.textContent = index === 0 ? '1 · Cover' : `${index + 1} · Image`;
      const actions = document.createElement('div');
      actions.className = 'product-edit__image-actions';
      const previous = document.createElement('button');
      previous.type = 'button';
      previous.innerHTML = icons.moveLeft;
      previous.dataset.constraintDisabled = String(index === 0);
      previous.disabled = index === 0;
      previous.setAttribute('aria-label', `Move image ${index + 1} one position earlier`);
      previous.addEventListener('click', () => vm.moveImage(index, index - 1));
      const next = document.createElement('button');
      next.type = 'button';
      next.innerHTML = icons.moveRight;
      next.dataset.constraintDisabled = String(index === state.form.images.length - 1);
      next.disabled = index === state.form.images.length - 1;
      next.setAttribute('aria-label', `Move image ${index + 1} one position later`);
      next.addEventListener('click', () => vm.moveImage(index, index + 1));
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.innerHTML = icons.trash;
      remove.setAttribute('aria-label', `Delete image ${index + 1}`);
      remove.addEventListener('click', () => vm.removeImage(index));
      actions.append(previous, next, remove);
      item.append(image, label, actions);
      return item;
    });
    container.replaceChildren(...items);
  }

  function renderConfirmation(state) {
    page.querySelector('[data-confirmation]')?.remove();
    dialogOpen = Boolean(state.confirmation);
    if (!state.confirmation) return;
    const withdrawing = state.confirmation === 'withdraw';
    const finalStatus = state.isDraft ? 'Draft' : 'Withdrawn';
    const savingDraft = state.isDraft && !withdrawing;
    const backdrop = document.createElement('div');
    backdrop.className = 'product-edit__backdrop';
    backdrop.dataset.confirmation = '';
    backdrop.innerHTML = `
      <section class="product-edit__dialog" role="dialog" aria-modal="true" aria-labelledby="edit-confirm-title">
        <div class="product-edit__dialog-icon">${withdrawing ? '!' : '✓'}</div>
        <h2 id="edit-confirm-title">${withdrawing ? 'Cancel editing?' : 'Save changes?'}</h2>
        <p>${withdrawing
    ? `The current changes will be saved and the product will move to ${finalStatus}. It will not be visible to customers.`
    : (savingDraft
      ? 'Essential fields are missing. The product will be saved as Draft and will not be visible to customers.'
      : 'All product information will be updated with the entered data.')}</p>
        <div class="product-edit__dialog-actions">
          <button type="button" data-close>Keep editing</button>
          <button type="button" class="${withdrawing ? 'is-withdraw' : ''}" data-confirm>
            ${state.status === PRODUCT_EDIT_STATUS.SAVING
    ? 'Saving…'
    : (withdrawing ? `Save as ${finalStatus}` : (savingDraft ? 'Save Draft' : 'Yes, save'))}
          </button>
        </div>
      </section>`;
    const busy = state.status === PRODUCT_EDIT_STATUS.SAVING;
    backdrop.querySelector('[data-close]').disabled = busy;
    backdrop.querySelector('[data-confirm]').disabled = busy;
    backdrop.querySelector('[data-close]').addEventListener('click', vm.closeConfirmation);
    backdrop.querySelector('[data-confirm]').addEventListener('click', async () => {
      const result = withdrawing ? await vm.confirmWithdraw() : await vm.confirmSave();
      if (result) onDone?.(result);
    });
    page.append(backdrop);
    backdrop.querySelector('[data-close]').focus();
  }

  function update(state) {
    if (state.status === PRODUCT_EDIT_STATUS.LOADING) {
      if (!page.querySelector('.product-edit__loading')) renderLoading();
      return;
    }
    if ([PRODUCT_EDIT_STATUS.NOT_FOUND, PRODUCT_EDIT_STATUS.ERROR].includes(state.status)) {
      renderUnavailable(state);
      return;
    }
    if (!form) renderForm(state);

    const alert = page.querySelector('[data-alert]');
    alert.hidden = !state.error;
    alert.textContent = state.error ?? '';
    page.querySelector('[data-dirty]').hidden = !state.isDirty;
    Object.keys(state.form).forEach((name) => {
      const message = page.querySelector(`[data-error-for="${name}"]`);
      const control = page.querySelector(`[name="${name}"]`) ?? page.querySelector(`#${name}`);
      if (message) message.textContent = state.errors[name] ?? '';
      control?.setAttribute('aria-invalid', state.errors[name] ? 'true' : 'false');
    });
    renderSelectedCategories(state);
    renderImages(state);
    form.querySelectorAll('button, input, textarea, select').forEach((control) => {
      control.disabled = state.status === PRODUCT_EDIT_STATUS.SAVING
        || control.dataset.constraintDisabled === 'true';
    });
    const statusControl = page.querySelector('#status');
    const availableStatuses = state.statusOptions.filter(({ value }) => (
      state.isDraft ? value === 'draft' : value !== 'draft'
    ));
    const currentStatusValues = [...statusControl.options].map((option) => option.value);
    const nextStatusValues = availableStatuses.map(({ value }) => value);
    if (currentStatusValues.join('|') !== nextStatusValues.join('|')) {
      statusControl.replaceChildren(...availableStatuses.map(
        ({ value, label }) => new Option(label, value),
      ));
    }
    statusControl.value = state.form.status;
    statusControl.disabled = state.isDraft || state.status === PRODUCT_EDIT_STATUS.SAVING;
    const selectedStatus = state.statusOptions.find(({ value }) => value === state.form.status);
    const statusTone = selectedStatus?.tone ?? 'neutral';
    statusControl.className = `product-edit__status-select product-edit__status-select--${statusTone}`;
    const actionsCard = page.querySelector('.product-edit__actions');
    actionsCard.dataset.statusTone = statusTone;
    const statusMeaning = page.querySelector('[data-status-meaning]');
    statusMeaning.className = `product-edit__status-meaning product-edit__status-meaning--${statusTone}`;
    statusMeaning.textContent = selectedStatus?.help ?? '';
    const updatedTime = page.querySelector('.product-edit__updated-at time');
    updatedTime.textContent = state.formattedUpdatedAt;
    if (state.updatedAt) updatedTime.dateTime = state.updatedAt;
    const draftNotice = page.querySelector('[data-draft-notice]');
    draftNotice.hidden = !state.isDraft;
    draftNotice.textContent = state.isDraft
      ? `This will be saved as Draft. Missing: ${state.missingEssentialLabels.join(', ')}.`
      : '';
    page.querySelector('[data-cancel-help]').textContent = state.isDraft
      ? 'Canceling will save this incomplete product as Draft.'
      : 'Canceling will save the product as Withdrawn.';
    if (state.confirmation || dialogOpen) renderConfirmation(state);
  }

  renderLoading();
  const unsubscribe = vm.state.subscribe(update);
  update(vm.state.value);

  return () => unsubscribe();
}
