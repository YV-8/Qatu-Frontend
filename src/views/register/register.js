import registerCss from './register.css?inline';
import { shadowBaseSheet } from '../../styles/shadow-base.js';

const registerStyleSheet = new CSSStyleSheet();
registerStyleSheet.replaceSync(registerCss);

class RegisterView extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        const page = document.createElement('main');
        page.className = 'auth';
        const card = document.createElement('section');
        card.className = 'auth__card';
        card.setAttribute('aria-labelledby', 'register-title');
        const title = document.createElement('h1');
        title.id = 'register-title';
        title.textContent = 'Create your account';
        const intro = document.createElement('p');
        intro.className = 'auth__intro';
        intro.textContent = 'Start by buying, then you can become a seller.';
        const notice = document.createElement('p');
        notice.className = 'auth__notice';
        notice.textContent = 'Demo only: no account is created and credentials are not verified or saved.';

        const form = document.createElement('form');
        form.className = 'auth__form';
        const nameLabel = document.createElement('label');
        nameLabel.htmlFor = 'register-name';
        nameLabel.textContent = 'Name';
        const nameInput = document.createElement('input');
        nameInput.id = 'register-name';
        nameInput.name = 'name';
        nameInput.type = 'text';
        nameInput.autocomplete = 'name';
        nameInput.placeholder = 'Alejandra Lopez';
        nameInput.required = true;
        const emailLabel = document.createElement('label');
        emailLabel.htmlFor = 'register-email';
        emailLabel.textContent = 'Email';
        const email = document.createElement('input');
        email.id = 'register-email';
        email.name = 'email';
        email.type = 'email';
        email.autocomplete = 'email';
        email.placeholder = 'alejandra@qatu.example.com';
        email.required = true;
        const passwordLabel = document.createElement('label');
        passwordLabel.htmlFor = 'register-password';
        passwordLabel.textContent = 'Password';
        const password = document.createElement('input');
        password.id = 'register-password';
        password.name = 'password';
        password.type = 'password';
        password.autocomplete = 'new-password';
        password.placeholder = '••••••••';
        password.required = true;
        const error = document.createElement('p');
        error.className = 'auth__error';
        error.setAttribute('role', 'alert');
        error.hidden = true;
        const submit = document.createElement('button');
        submit.type = 'submit';
        submit.textContent = 'Create account';
        form.append(nameLabel, nameInput, emailLabel, email, passwordLabel, password, error, submit);
        this.setAuthState = ({ status, error: message }) => {
            error.textContent = message ?? '';
            error.hidden = !message;
            submit.disabled = status === 'submitting';
            form.setAttribute('aria-busy', String(status === 'submitting'));
        };

        const switchText = document.createElement('p');
        switchText.className = 'auth__switch';
        const loginLink = document.createElement('a');
        loginLink.href = '/login';
        loginLink.textContent = 'Log in';
        switchText.append('Do you already have an account? ', loginLink);
        card.append(title, intro, notice, form, switchText);
        page.append(card);
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, registerStyleSheet];
        this.shadowRoot.appendChild(page);

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const values = new FormData(form);
            const credentials = {
                name: String(values.get('name') ?? '').trim(),
                email: String(values.get('email') ?? '').trim(),
                password: String(values.get('password') ?? ''),
            };
            if (!credentials.name || !credentials.email || !credentials.password.trim()) {
                error.textContent = 'Please fill in all fields.';
                error.hidden = false;
                return;
            }
            this.dispatchEvent(new CustomEvent('register-submit', { detail: credentials }));
        });
    }
}

if (!customElements.get('register-view')) {
    customElements.define('register-view', RegisterView);
}

export function createRegisterPage(authVm, navigate) {
    const view = document.createElement('register-view');
    view.addEventListener('register-submit', async (event) => {
        const request = authVm.register(event.detail);
        view.setAuthState(authVm.state.value);
        if (await request) navigate('/');
        view.setAuthState(authVm.state.value);
    });
    return view;
}
