import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { PRODUCT_DESCRIPTION, PRODUCT_NAME } from '@/lib/brand';
import './globals.css';

const hanken = localFont({
    src: './fonts/hanken.woff2',
    weight: '400 700',
    display: 'swap',
    variable: '--font-hanken',
});

const inter = localFont({
    src: './fonts/inter.woff2',
    weight: '400 700',
    display: 'swap',
    variable: '--font-inter',
});

const jetbrainsMono = localFont({
    src: './fonts/jetbrains-mono.woff2',
    weight: '400 700',
    display: 'swap',
    variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
    title: {
        default: PRODUCT_NAME,
        template: `%s · ${PRODUCT_NAME}`,
    },
    description: PRODUCT_DESCRIPTION,
    applicationName: PRODUCT_NAME,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    const locale = await getLocale();
    const messages = await getMessages();

    return (
        <html
            lang={locale}
            className={`${hanken.variable} ${inter.variable} ${jetbrainsMono.variable}`}
        >
            <body>
                <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
            </body>
        </html>
    );
}
