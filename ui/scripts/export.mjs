import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';

await mkdir('out/static', {recursive: true});
await cp('out/_next', 'out/static/_next', {recursive: true});
const prefix = '{% if network %}{{ network }} {% endif %}';
const urlPrefix =
    '{% if network %}network/{{ network|urlencode|replace("/", "%2F") }}/{% endif %}';

for (const [page, title, heading, description] of [
    [
        'reachability',
        'Charging Coverage',
        'EV Charging Reachability Map',
        'Interactive EV charging reachability',
    ],
    [
        'closest',
        'Closest Charging',
        'EV Charger Map',
        'nearest EV charging station',
    ],
]) {
    let html = await readFile(`out/${page}.html`, 'utf8');
    const replace = (before, after) => {
        if (!html.includes(before))
            throw new Error(`Missing ${before} in ${page}.html`);
        html = html.replace(before, after);
    };
    replace(`>${title}</title>`, `>${prefix}${title}</title>`);
    replace(heading, `${prefix}${heading}`);
    replace(description, description.replace('EV', `${prefix}EV`));
    replace(
        `chargercoverage.com/${page}.html`,
        `chargercoverage.com/${urlPrefix}${page}.html`,
    );
    replace('"network":null', '"network":{{ network|default(none)|tojson }}');
    replace(
        '"networkInfo":null',
        '"networkInfo":{{ network_info|default(none)|tojson }}',
    );
    const intro = html.match(
        /<div class="seo-static"><h1>.*?<\/h1><p>.*?<\/p>/,
    );
    if (!intro) throw new Error(`Missing SEO introduction in ${page}.html`);
    replace(
        intro[0],
        `${intro[0]}{% if network_info %}<p class="network-summary">{{ network_info }}</p>{% endif %}`,
    );
    await writeFile(`out/${page}.html`, html);
}

let index = await readFile('out/index.html', 'utf8');
const listing = `<section id="server-network-list" class="mx-auto max-w-6xl px-5 py-14 sm:px-8"><h2>Supported networks</h2><ul>{% for network in networks %}<li><a href="/network/{{ network|urlencode|replace('/', '%2F') }}/reachability.html">{{ network }}</a></li>{% endfor %}</ul></section>`;
if (!index.includes('<script id="__NEXT_DATA__"'))
    throw new Error('Missing Next data in index.html');
index = index.replace(
    '<script id="__NEXT_DATA__"',
    `${listing}<script id="__NEXT_DATA__"`,
);
await writeFile('out/index.html', index);
if (
    process.env.CHARGERCOVERAGE_ENABLE_DEBUG !== 'true' &&
    process.env.NEXT_PUBLIC_ENABLE_DEBUG !== 'true'
) {
    await rm('out/query.html', {force: true});
}
