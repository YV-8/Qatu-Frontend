import loginCss from './login.css?inline';
import { shadowBaseSheet } from '../../styles/shadow-base.js';
import { session } from '../../viewmodels/session-store.js';

const loginStyleSheet = new CSSStyleSheet();
loginStyleSheet.replaceSync(loginCss);

class LoginView extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        const page = document.createElement('main');
        page.className = 'auth';
        const card = document.createElement('section');
        card.className = 'auth__card';
        card.setAttribute('aria-labelledby', 'login-title');
        const title = document.createElement('h1');
        title.id = 'login-title';
        title.textContent = 'Welcome back';
        const intro = document.createElement('p');
        intro.className = 'auth__intro';
        intro.textContent = 'Sign in to buy, sell or manage.';
        const notice = document.createElement('p');
        notice.className = 'auth__notice';
        notice.textContent = 'Use the email and password of your Qatu account.';

        const form = document.createElement('form');
        form.className = 'auth__form';
        const identifierLabel = document.createElement('label');
        identifierLabel.htmlFor = 'login-identifier';
        identifierLabel.textContent = 'Email';
        const identifier = document.createElement('input');
        identifier.id = 'login-identifier';
        identifier.name = 'identifier';
        identifier.type = 'text';
        identifier.autocomplete = 'username';
        identifier.placeholder = 'alejandra@qatu.example.com';
        identifier.required = true;
        const passwordLabel = document.createElement('label');
        passwordLabel.htmlFor = 'login-password';
        passwordLabel.textContent = 'Password';
        const password = document.createElement('input');
        password.id = 'login-password';
        password.name = 'password';
        password.type = 'password';
        password.autocomplete = 'current-password';
        password.placeholder = '••••••••';
        password.required = true;
        const error = document.createElement('p');
        error.className = 'auth__error';
        error.setAttribute('role', 'alert');
        error.hidden = true;
        const submit = document.createElement('button');
        submit.type = 'submit';
        submit.textContent = 'Log in';
        form.append(identifierLabel, identifier, passwordLabel, password, error, submit);
        this.setAuthState = ({ status, error: message }) => {
            error.textContent = message ?? '';
            error.hidden = !message;
            submit.disabled = status === 'submitting';
            form.setAttribute('aria-busy', String(status === 'submitting'));
        };

        const switchText = document.createElement('p');
        switchText.className = 'auth__switch';
        const registerLink = document.createElement('a');
        registerLink.href = '/signup';
        registerLink.textContent = 'Register';
        switchText.append('Don’t have an account? ', registerLink);
        card.append(title, intro, notice, form, switchText);
        page.append(card);
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, loginStyleSheet];
        this.shadowRoot.appendChild(page);

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const values = new FormData(form);
            const credentials = {
                identifier: String(values.get('identifier') ?? '').trim(),
                password: String(values.get('password') ?? ''),
            };
            if (!credentials.identifier || !credentials.password.trim()) {
                error.textContent = 'Please fill in all fields.';
                error.hidden = false;
                return;
            }
            this.dispatchEvent(new CustomEvent('login-submit', { detail: credentials }));
        });
    }
}

if (!customElements.get('login-view')) {
    customElements.define('login-view', LoginView);
}

export function createLoginPage(authVm, navigate) {
    const view = document.createElement('login-view');
    view.addEventListener('login-submit', async (event) => {
        const request = authVm.login(event.detail);
        view.setAuthState(authVm.state.value);
        const succeeded = await request;
        view.setAuthState(authVm.state.value);
        if (succeeded) {
            // Role routing (S1): admin goes to the admin workspace, everyone else home.
            navigate(session.user.value?.role === 'admin' ? '/admin' : '/');
        }
    });
    return view;
}
