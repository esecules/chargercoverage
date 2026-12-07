import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {mountPageNav} from '../src/nav/page-nav.ts';
import {
    closestHelp,
    reachabilityHelp,
    HelpContent,
    HelpSection,
} from '../src/pages/help-content.ts';

class Element extends EventTarget {
    constructor(tagName) {
        super();
        this.tagName = tagName;
        this.children = [];
        this.attributes = {};
    }
    setAttribute(name, value) {
        this.attributes[name] = value;
    }
    append(...children) {
        this.children.push(...children);
    }
    contains(target) {
        return (
            this === target ||
            this.children.some((child) => child.contains(target))
        );
    }
    find(predicate) {
        if (predicate(this)) return this;
        for (const child of this.children) {
            const result = child.find(predicate);
            if (result) return result;
        }
    }
    showModal() {
        this.open = true;
    }
    close() {
        this.open = false;
        this.dispatchEvent(new Event('close'));
    }
    focus() {
        this.focused = true;
    }
}

test('page help opens with the supplied content and closes', () => {
    const oldDocument = globalThis.document;
    const oldWindow = globalThis.window;
    const document = new EventTarget();
    document.createElement = (tag) => new Element(tag);
    document.body = new Element('body');
    globalThis.document = document;
    globalThis.window = {location: {pathname: '/closest.html'}};
    try {
        const content = new HelpContent('Help title', [
            ...closestHelp.sections,
            new HelpSection('/second.jpg', 'Second image', [
                'Second paragraph',
                'Another paragraph',
            ]),
        ]);
        mountPageNav(content);
        const find = (predicate) => document.body.find(predicate);
        const toggle = find(
            (element) => element.className === 'page-nav__toggle',
        );
        const menu = find((element) => element.className === 'page-nav__menu');
        const help = find((element) => element.textContent === 'Help');
        const dialog = find((element) => element.tagName === 'dialog');
        assert.equal(
            dialog.find((element) => element.tagName === 'img').src,
            closestHelp.sections[0].image,
        );
        assert.equal(
            dialog.find((element) => element.tagName === 'p').textContent,
            closestHelp.sections[0].paragraphs[0],
        );
        assert.deepEqual(
            dialog.children
                .slice(1, -1)
                .map((element) => [
                    element.tagName,
                    element.src ?? element.textContent,
                    element.alt,
                ]),
            [
                [
                    'img',
                    closestHelp.sections[0].image,
                    closestHelp.sections[0].imageAlt,
                ],
                ['p', closestHelp.sections[0].paragraphs[0], undefined],
                ['img', '/second.jpg', 'Second image'],
                ['p', 'Second paragraph', undefined],
                ['p', 'Another paragraph', undefined],
            ],
        );
        toggle.dispatchEvent(new Event('click'));
        assert.equal(menu.hidden, false);
        help.dispatchEvent(new Event('click'));
        assert.equal(menu.hidden, true);
        assert.equal(dialog.open, true);
        dialog
            .find((element) => element.textContent === 'Close')
            .dispatchEvent(new Event('click'));
        assert.equal(dialog.open, false);
        assert.equal(toggle.focused, true);
        assert.notEqual(
            reachabilityHelp.sections[0].image,
            closestHelp.sections[0].image,
        );
        assert.equal(reachabilityHelp.sections[0].paragraphs.length, 2);
    } finally {
        globalThis.document = oldDocument;
        globalThis.window = oldWindow;
    }
});

test('coverage navigation preserves the latest query parameters', () => {
    const oldDocument = globalThis.document;
    const oldWindow = globalThis.window;
    const document = new EventTarget();
    document.createElement = (tag) => new Element(tag);
    document.body = new Element('body');
    globalThis.document = document;
    globalThis.window = {
        location: {pathname: '/reachability.html', search: '?km_limit=100'},
    };
    try {
        mountPageNav();
        const find = (label) =>
            document.body.find((element) => element.textContent === label);
        const reachability = find('Fast Charging Reachability');
        const closest = find('Closest Charger Distance');
        const home = find('Home');
        assert.equal(closest.href, '/closest.html?km_limit=100');
        globalThis.window.location.search = '?km_limit=200&networks=A%2CB';
        document.body
            .find((element) => element.className === 'page-nav__toggle')
            .dispatchEvent(new Event('click'));
        assert.equal(closest.href, '/closest.html?km_limit=200&networks=A%2CB');
        assert.equal(
            reachability.href,
            '/reachability.html?km_limit=200&networks=A%2CB',
        );
        assert.equal(home.href, '/index.html');
        globalThis.window.location.search = '';
        closest.dispatchEvent(new Event('click'));
        assert.equal(closest.href, '/closest.html');
    } finally {
        globalThis.document = oldDocument;
        globalThis.window = oldWindow;
    }
});
