import {strict as assert} from 'node:assert';
import {readFile, access} from 'node:fs/promises';
import {test} from 'node:test';

test('exported pages resolve all prefixed assets inside the export root', async () => {
    for (const page of ['index', 'reachability', 'closest', 'spt']) {
        const html = await readFile(`out/${page}.html`, 'utf8');
        const urls = [
            ...html.matchAll(
                /(?:src|href)="(\/static\/_next\/[^"?]+)(?:\?[^\"]*)?"/g,
            ),
        ];
        assert.ok(urls.length > 0, `${page} references Next assets`);
        for (const [, url] of urls) await access(`out${url}`);
        if (page === 'spt') assert.doesNotMatch(html, /\{%|\{\{/);
    }
    assert.match(
        await readFile('out/sitemap.xml', 'utf8'),
        /\{% for network in networks %\}/,
    );
    await access('out/img/reachability_map.jpg');
    await access('out/img/closest_charging_map.jpg');
});

test('dynamic pages expose Jinja context and Next hydration data', async () => {
    for (const page of ['reachability', 'closest']) {
        const html = await readFile(`out/${page}.html`, 'utf8');
        assert.match(
            html,
            /"network":\{\{ network\|default\(none\)\|tojson \}\}/,
        );
        assert.match(html, /\{% if network %\}\{\{ network \}\}/);
        assert.match(html, /network\|urlencode/);
        assert.match(
            html,
            /"networkInfo":\{\{ network_info\|default\(none\)\|tojson \}\}/,
        );
        assert.match(
            html,
            /<p class="network-summary">\{\{ network_info \}\}<\/p>/,
        );
        assert.match(
            html,
            /\.seo-static\{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect\(0,0,0,0\);white-space:nowrap\}/,
        );
    }
    assert.match(
        await readFile('out/index.html', 'utf8'),
        /\{% for network in networks %\}/,
    );
});
