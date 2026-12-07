import {useEffect, useState} from 'react';
import Head from 'next/head';
import type {GetStaticProps} from 'next';
import {encodeNetwork} from '../src/pages/network-params';

export const getStaticProps: GetStaticProps = async () => {
    const {readFile} = await import('node:fs/promises');
    const html = await readFile('index.html', 'utf8');
    const body = html.match(/<main>[\s\S]*?<\/footer>/)?.[0] ?? '';
    return {
        props: {
            body: body.replace(
                /\{% for network in networks %\}[\s\S]*?\{% endfor %\}/,
                '',
            ),
        },
    };
};

export default function Home({body}: {body: string}) {
    const [networks, setNetworks] = useState<{network: string}[]>([]);
    useEffect(() => {
        void import('../src/faro');
        fetch('/data/api/v1/station/networks')
            .then((r) => {
                if (!r.ok) throw new Error('Failed to load networks');
                return r.json();
            })
            .then((items) => {
                document.getElementById('server-network-list')?.remove();
                setNetworks(items);
            })
            .catch(() => {});
    }, []);
    useEffect(() => {
        const list = document.getElementById('network-list');
        if (!list) return;
        list.replaceChildren(
            ...networks.map(({network}) => {
                const item = document.createElement('li');
                const link = document.createElement('a');
                link.href = `/network/${encodeNetwork(network)}/reachability.html`;
                link.className =
                    'text-emerald-700 hover:text-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600';
                link.textContent = network;
                item.append(link);
                return item;
            }),
        );
    }, [networks]);
    return (
        <>
            <Head>
                <title>
                    Charger Coverage - EV Charging Network Coverage Maps
                </title>
                <meta
                    name="description"
                    content="Interactive EV charging network coverage maps for the USA and Canada."
                />
                <link rel="canonical" href="https://chargercoverage.com/" />
            </Head>
            <div dangerouslySetInnerHTML={{__html: body}} />
        </>
    );
}
