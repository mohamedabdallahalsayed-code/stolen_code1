import type { Metadata, Viewport } from 'next'
import { Cairo, Playfair_Display, JetBrains_Mono } from 'next/font/google'
import { Providers } from './providers'
import './globals.css'

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  variable: '--font-serif',
  display: 'swap',
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'الشفرة المسروقة — كشف الحقيقة | Unveiled Truth',
  description: 'لعبة تحقيق سينمائية — كشف الجاني، واجه المشتبه بهم، واحل القضية. تشغل على الويب والجوال. | A cinematic Arabic detective game — interrogate suspects, connect evidence, and solve the case.',
  generator: 'Unveiled Truth',
  keywords: ['لعبة تحقيق', 'mystery game', 'detective game', 'arabic game', 'كشف الحقيقة', 'الشفرة المسروقة'],
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    title: 'الشفرة المسروقة — كشف الحقيقة',
    description: 'لعبة تحقيق سينمائية تجمعك بقضايا مثيرة. واجه المشتبه بهم وحل الجريمة.',
    type: 'website',
    locale: 'ar_AE',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'الشفرة المسروقة — Unveiled Truth',
    description: 'A cinematic Arabic detective mystery game',
  },
}


export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  colorScheme: 'dark',
  themeColor: '#020205',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="ar"
      dir="auto"
      className={`dark ${cairo.variable} ${playfair.variable} ${jetbrains.variable}`}
      style={{ background: '#020205' }}
      suppressHydrationWarning
    >
      <body
        className="antialiased overflow-hidden"
        style={{ fontFamily: 'var(--font-cairo), system-ui, sans-serif', background: 'var(--void-deep, #020205)' }}
        suppressHydrationWarning
      >
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
