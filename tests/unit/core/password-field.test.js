import { createPasswordField } from '../../../src/core/password-field.js';

describe('password-field', () => {
    test('el campo de contraseña alterna visibilidad entre oculta y texto plano', () => {
        const { wrapper, input } = createPasswordField({ id: 'test-pw' });
        const toggle = wrapper.children[1];

        expect(input.type).toBe('password');
        expect(toggle.getAttribute('aria-pressed')).toBe('false');
        expect(toggle.getAttribute('aria-label')).toBe('Show password');

        toggle.click();
        expect(input.type).toBe('text');
        expect(toggle.getAttribute('aria-pressed')).toBe('true');
        expect(toggle.getAttribute('aria-label')).toBe('Hide password');

        toggle.click();
        expect(input.type).toBe('password');
        expect(toggle.getAttribute('aria-pressed')).toBe('false');
        expect(toggle.getAttribute('aria-label')).toBe('Show password');
    });
});

