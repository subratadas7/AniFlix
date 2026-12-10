import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function RootHtml({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        <title>ANIFLIX — Anime Streaming Platform</title>
        <meta name="application-name" content="ANIFLIX" />
        <meta
          name="description"
          content="ANIFLIX is an anime-exclusive platform for anime series, anime movies, OVAs, ONAs, and specials."
        />
        <meta name="theme-color" content="#0F0F0F" />
        <meta property="og:title" content="ANIFLIX" />
        <meta
          property="og:description"
          content="ANIFLIX — Anime series, anime movies, OVAs, ONAs, and specials."
        />
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <meta
          httpEquiv="Content-Security-Policy"
          content="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://*.supabase.co http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*; object-src 'none'; base-uri 'self';"
        />
        <ScrollViewStyleReset />
      </head>
      <body style={{ backgroundColor: '#0F0F0F', color: '#FFFFFF' }}>{children}</body>
    </html>
  );
}
