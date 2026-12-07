import {useEffect} from 'react';
import Head from 'next/head';

export default function Spt() {
    useEffect(() => {
        void import('../src/pages/spt');
    }, []);
    return (
        <Head>
            <title>Charger Coverage - Shortest Path Tree</title>
        </Head>
    );
}
