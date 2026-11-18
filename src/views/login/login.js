import loginCss from './login.css?inline';
import { shadowBaseSheet } from '../../styles/shadow-base.js';
import { session } from '../../viewmodels/session-store.js';
import { showToast } from '../../core/toast.js';
import { consumeReturnTo } from '../../core/return-to.js';
import { createGoogleAuthSection, bindGoogleAuth, authSocialSheet } from '../../core/google-identity.js';
import { createPasswordField, passwordFieldSheet } from '../../core/password-field.js';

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
        identifier.type = 'email';
        identifier.autocomplete = 'email';
        identifier.placeholder = 'email@qatu.example.com';
        identifier.required = true;
        const passwordLabel = document.createElement('label');
        passwordLabel.htmlFor = 'login-password';
        passwordLabel.textContent = 'Password';
        const { wrapper: passwordField } = createPasswordField({
            id: 'login-password',
            name: 'password',
            autocomplete: 'current-password',
            placeholder: '••••••••',
        });
        const error = document.createElement('p');
        error.className = 'auth__error';
        error.setAttribute('role', 'alert');
        error.hidden = true;
        const submit = document.createElement('button');
        submit.type = 'submit';
        submit.textContent = 'Log in';
        form.append(identifierLabel, identifier, passwordLabel, passwordField, error, submit);

        const googleSection = createGoogleAuthSection(this);
        this.setAuthState = ({ status, error: message }) => {
            const busy = status === 'submitting';
            error.textContent = message ?? '';
            error.hidden = !message;
            submit.disabled = busy;
            googleSection.setBusy(busy);
            form.setAttribute('aria-busy', String(busy));
        };

        const switchText = document.createElement('p');
        switchText.className = 'auth__switch';
        const registerLink = document.createElement('a');
        registerLink.href = '/signup';
        registerLink.textContent = 'Register';
        switchText.append('Don’t have an account? ', registerLink);
        card.append(title, intro, notice, form, ...googleSection.elements, switchText);
        page.append(card);
        this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, loginStyleSheet, authSocialSheet, passwordFieldSheet];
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
    const onSuccess = () => {
        showToast('Successful login');
        const returnTo = consumeReturnTo();
        const isAdmin = session.user.value?.role === 'admin';
        // Role routing (S1): admin returns to preserved admin subpage or /admin; everyone else back/home.
        navigate(isAdmin && !returnTo.startsWith('/admin') ? '/admin' : returnTo);
    };

    view.addEventListener('login-submit', async (event) => {
        const request = authVm.login(event.detail);
        view.setAuthState(authVm.state.value);
        const succeeded = await request;
        view.setAuthState(authVm.state.value);
        if (succeeded) onSuccess();
    });

    bindGoogleAuth({ view, authVm, onSuccess });
    return view;
}
