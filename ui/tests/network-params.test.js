import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {
    defaultDcMinimum,
    encodeNetwork,
    networksFromUrl,
} from '../src/pages/network-params.ts';

test('network paths use URL encoding compatible with Jinja', () => {
    assert.equal(encodeNetwork("A/B !'()*"), 'A%2FB%20%21%27%28%29%2A');
});

for (const page of ['reachability', 'closest']) {
    test(`${page} network path defaults to zero DC chargers`, () => {
        assert.equal(defaultDcMinimum(`/network/Tesla/${page}.html`), 0);
        assert.equal(defaultDcMinimum(`/${page}.html`), 2);
        assert.equal(defaultDcMinimum(`/network/Tesla/other.html`), 2);
    });

    test(`${page} network path adds to query networks`, () => {
        const path = `/network/A%20%26%20B/${page}.html`;
        assert.equal(networksFromUrl(path, ''), 'A & B');
        assert.equal(networksFromUrl(path, '?networks=Tesla'), 'Tesla,A & B');
        assert.equal(networksFromUrl(path, '?networks=A+%26+B'), 'A & B');
        assert.equal(
            networksFromUrl(`/${page}.html`, '?networks=Tesla'),
            'Tesla',
        );
        assert.equal(
            networksFromUrl(`/network/%ZZ/${page}.html`, '?networks=Tesla'),
            'Tesla',
        );
    });
}
