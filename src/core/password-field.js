const EYE_OPEN_SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>`;

const EYE_CLOSED_SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94"/>
    <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>`;

export const passwordFieldSheet = new CSSStyleSheet();
passwordFieldSheet.replaceSync(`
  .auth__password {
    position: relative;
    display: flex;
    align-items: center;
  }

  .auth__password input {
    padding-right: 44px;
  }

  .auth__password-toggle {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--color-text-muted);
    cursor: pointer;
  }

  .auth__password-toggle:hover {
    color: var(--color-text);
    background: var(--color-surface-alt);
  }
`);

/**
 * Crea un campo de contraseña con botón accesible para mostrar/ocultar texto.
 */
export function createPasswordField({
  id,
  name = 'password',
  autocomplete = 'current-password',
  placeholder = '••••••••',
} = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'auth__password';

  const input = document.createElement('input');
  input.id = id;
  input.name = name;
  input.type = 'password';
  input.autocomplete = autocomplete;
  input.placeholder = placeholder;
  input.required = true;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'auth__password-toggle';
  toggle.setAttribute('aria-label', 'Show password');
  toggle.setAttribute('aria-pressed', 'false');
  toggle.innerHTML = EYE_OPEN_SVG;

  toggle.addEventListener('click', () => {
    const visible = input.type === 'text';
    input.type = visible ? 'password' : 'text';
    toggle.setAttribute('aria-pressed', String(!visible));
    toggle.setAttribute('aria-label', visible ? 'Show password' : 'Hide password');
    toggle.innerHTML = visible ? EYE_OPEN_SVG : EYE_CLOSED_SVG;
  });

  wrap.append(input, toggle);
  return { wrapper: wrap, input };
}

