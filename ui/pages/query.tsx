import {useEffect} from 'react';
import Head from 'next/head';

export default function Query() {
    useEffect(() => {
        void import('../src/pages/query');
    }, []);
    return (
        <Head>
            <title>Charger Coverage - Query (dev only)</title>
            <meta name="robots" content="noindex" />
        </Head>
    );
}
