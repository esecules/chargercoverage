import type {AppProps} from 'next/app';
import '../src/styles.css';
import '../src/map/geocoding-search.css';
import '../src/tailwind.css';

export default function App({Component, pageProps}: AppProps) {
    return <Component {...pageProps} />;
}
