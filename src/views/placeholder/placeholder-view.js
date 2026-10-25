export function renderPlaceholderView(title) {
    return () => {
        const section = document.createElement('section');

        const heading = document.createElement('h2');
        heading.textContent = title;

        const note = document.createElement('p');
        note.className = 'text-muted';
        note.textContent = 'Próximamente.';

        section.append(heading, note);
        return section;
    };
}