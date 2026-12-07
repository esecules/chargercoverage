export function mountPageTitle(title: string, subtitle: string) {
    const el = document.createElement('header');
    el.className = 'page-title';
    const h = document.createElement('h1');
    h.textContent = title;
    const p = document.createElement('span');
    p.textContent = subtitle;
    el.append(h, p);
    document.body.append(el);
}
