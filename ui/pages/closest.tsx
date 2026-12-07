import {useEffect} from 'react';
import Head from 'next/head';
import type {GetStaticProps} from 'next';
import {encodeNetwork} from '../src/pages/network-params';

export const getStaticProps: GetStaticProps = async () => ({
    props: {network: null, networkInfo: null},
});

export default function Closest({
    network,
    networkInfo,
}: {
    network: string | null;
    networkInfo: string | null;
}) {
    useEffect(() => {
        document.body.classList.add('map-page');
        void import('../src/pages/closest');
    }, []);
    return (
        <>
            <Head>
                <title>
                    {network
                        ? `${network} Closest Charging`
                        : 'Closest Charging'}
                </title>
                <meta
                    name="description"
                    content={`Interactive map of distance to the nearest ${network ? `${network} ` : ''}EV charging station in the USA and Canada.`}
                />
                <link
                    rel="canonical"
                    href={`https://chargercoverage.com/${network ? `network/${encodeNetwork(network)}/` : ''}closest.html`}
                />
            </Head>
            <div className="seo-static">
                <h1>{`Charger Coverage - Distance to Closest ${network ? `${network} ` : ''}EV Charger Map`}</h1>
                <p>
                    Interactive map colored by distance to the nearest EV
                    charging station. Filter by network, plug type and vehicle
                    range.
                </p>
                {networkInfo && (
                    <p className="network-summary">{networkInfo}</p>
                )}
                <nav>
                    <a href="/">Home</a> |{' '}
                    <a href="/reachability.html">Charging Reachability</a>
                </nav>
            </div>
            <style>
                {
                    '.seo-static{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}'
                }
            </style>
        </>
    );
}
