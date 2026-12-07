import {useEffect} from 'react';
import Head from 'next/head';
import type {GetStaticProps} from 'next';
import {encodeNetwork} from '../src/pages/network-params';

export const getStaticProps: GetStaticProps = async () => ({
    props: {network: null, networkInfo: null},
});

export function Reachability({
    network,
    networkInfo,
}: {
    network: string | null;
    networkInfo: string | null;
}) {
    useEffect(() => {
        document.body.classList.add('map-page');
        void import('../src/pages/reachability');
    }, []);
    return (
        <>
            <Head>
                <title>
                    {network
                        ? `${network} Charging Coverage`
                        : 'Charging Coverage'}
                </title>
                <meta
                    name="description"
                    content={`Interactive ${network ? `${network} ` : ''}EV charging reachability map for the USA and Canada.`}
                />
                <link
                    rel="canonical"
                    href={`https://chargercoverage.com/${network ? `network/${encodeNetwork(network)}/` : ''}reachability.html`}
                />
            </Head>
            <div className="seo-static">
                <h1>{`Charger Coverage - ${network ? `${network} ` : ''}EV Charging Reachability Map`}</h1>

                <p>
                    Interactive map showing how reachable each area of the USA
                    and Canada is from the public EV charging network. Filter by
                    network, plug type and vehicle range.
                </p>
                {networkInfo && (
                    <p className="network-summary">{networkInfo}</p>
                )}
                <nav>
                    <a href="/">Home</a> |{' '}
                    <a href="/closest.html">Closest Charger Distance</a>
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

export default Reachability;
