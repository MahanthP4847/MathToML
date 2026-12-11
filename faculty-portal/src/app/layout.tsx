import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MATH to ML 🔺️ — Faculty Cross-Subject Starter Kit',
  description:
    'Align 1st-year engineering math notation with 3rd-year AI/ML terminology and inspect live anonymous lecture confusion hotspots.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F4FAF7] text-[#0F172A] font-sans selection:bg-emerald-100 selection:text-emerald-900">
        {children}
      </body>
    </html>
  );
}
