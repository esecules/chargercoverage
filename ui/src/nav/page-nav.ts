import {registerControlPanel} from '../map/control-panels';
import type {HelpContent} from '../pages/help-content';

const pages = [
    {href: '/index.html', label: 'Home'},
    {href: '/reachability.html', label: 'Fast Charging Reachability'},
    {href: '/closest.html', label: 'Closest Charger Distance'},
    ...(process.env.NODE_ENV === 'development' ||
    process.env.NEXT_PUBLIC_ENABLE_DEBUG === 'true'
        ? [
              {href: '/spt.html', label: 'Shortest Path Tree'},
              {href: '/query.html', label: 'Debug Query'},
          ]
        : []),
];

export function mountPageNav(help?: HelpContent) {
    const nav = document.createElement('nav');
    nav.className = 'page-nav';
    nav.setAttribute('aria-label', 'Pages');

    const toggle = document.createElement('button');
    toggle.className = 'page-nav__toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-label', 'Open page menu');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'page-nav-menu');

    for (let index = 0; index < 3; index++) {
        const line = document.createElement('span');
        line.className = 'page-nav__icon';
        line.setAttribute('aria-hidden', 'true');
        toggle.append(line);
    }

    const menu = document.createElement('ul');
    menu.className = 'page-nav__menu';
    menu.id = 'page-nav-menu';
    menu.hidden = true;

    const updateCoverageLinks: (() => void)[] = [];
    for (const page of pages) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = page.href;
        if (
            page.href === '/reachability.html' ||
            page.href === '/closest.html'
        ) {
            const updateLink = () => {
                link.href = page.href + (window.location.search || '');
            };
            updateLink();
            updateCoverageLinks.push(updateLink);
            link.addEventListener('click', updateLink);
        }
        link.textContent = page.label;
        if (
            window.location.pathname
                .replace(/\/$/, '')
                .replace(/\.html$/, '') === page.href.replace(/\.html$/, '')
        ) {
            link.setAttribute('aria-current', 'page');
        }
        item.append(link);
        menu.append(item);
    }

    const panel = registerControlPanel(() => setMenuOpen(false));
    const setMenuOpen = (isOpen: boolean) => {
        if (isOpen) {
            updateCoverageLinks.forEach((updateLink) => updateLink());
            panel.open();
        } else panel.close();
        menu.hidden = !isOpen;
        toggle.setAttribute('aria-expanded', String(isOpen));
        toggle.setAttribute(
            'aria-label',
            isOpen ? 'Close page menu' : 'Open page menu',
        );
    };

    if (help) {
        const dialog = document.createElement('dialog');
        dialog.className = 'page-help';
        dialog.setAttribute('aria-labelledby', 'page-help-title');
        const title = document.createElement('h2');
        title.id = 'page-help-title';
        title.textContent = help.title;
        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = 'Close';
        close.addEventListener('click', () => dialog.close());
        dialog.append(title);
        for (const section of help.sections) {
            const image = document.createElement('img');
            image.src = section.image;
            image.alt = section.imageAlt;
            dialog.append(image);
            for (const text of section.paragraphs) {
                const paragraph = document.createElement('p');
                paragraph.textContent = text;
                dialog.append(paragraph);
            }
        }
        dialog.append(close);
        document.body.append(dialog);

        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Help';
        button.addEventListener('click', () => {
            setMenuOpen(false);
            dialog.showModal();
        });
        dialog.addEventListener('close', () => toggle.focus());
        item.append(button);
        menu.append(item);
    }

    toggle.addEventListener('click', () => {
        setMenuOpen(menu.hidden === true);
    });

    document.addEventListener('pointerdown', (event) => {
        if (!nav.contains(event.target as Node)) {
            setMenuOpen(false);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !menu.hidden) {
            setMenuOpen(false);
            toggle.focus();
        }
    });

    nav.append(toggle, menu);
    document.body.append(nav);
}
