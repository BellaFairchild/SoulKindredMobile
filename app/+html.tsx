import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * This file is web-only and used to configure the root HTML for every
 * web page during static rendering.
 */
export default function Root({ children }: PropsWithChildren) {
    return (
        <html lang="en">
            <head>
                <meta charSet="utf-8" />
                <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
                <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

                {/* Load Figma prototype typography: Fraunces (editorial display) + Manrope (UI sans) */}
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,SOFT,WONK,wght@9..144,0,1,400..600&family=Manrope:wght@400;500;600;700;800&display=swap"
                    rel="stylesheet"
                />

                {/*
                  Disable body scrolling on web. This makes ScrollView components work as expected.
                */}
                <ScrollViewStyleReset />

                {/* Add any additional <head> elements here */}
            </head>
            <body style={{ backgroundColor: '#070E20' }}>{children}</body>
        </html>
    );
}
