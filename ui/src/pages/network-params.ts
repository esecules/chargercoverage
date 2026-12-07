const networkPagePath = /^\/network\/([^/]+)\/(?:reachability|closest)\.html$/;

export function encodeNetwork(network: string): string {
    return encodeURIComponent(network).replace(
        /[!'()*]/g,
        (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
    );
}

export function defaultDcMinimum(pathname: string): number {
    return networkPagePath.test(pathname) ? 0 : 2;
}

export function networksFromUrl(pathname: string, search: string): string {
    const networks = new URLSearchParams(search).get('networks') ?? '';
    const match = pathname.match(networkPagePath);
    if (!match) return networks;

    let network: string;
    try {
        network = decodeURIComponent(match[1]);
    } catch {
        return networks;
    }
    const selected = networks ? networks.split(',') : [];
    if (!selected.includes(network)) selected.push(network);
    return selected.join(',');
}
