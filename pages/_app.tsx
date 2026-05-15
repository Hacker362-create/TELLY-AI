import '../styles/globals.css'
import type { AppProps } from 'next/app'
import { SafeModeProvider } from '../context/SafeModeContext'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <SafeModeProvider>
      <Component {...pageProps} />
    </SafeModeProvider>
  )
}
