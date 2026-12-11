import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Math-to-ML Bridge — Faculty Cross-Subject Starter Kit',
  description:
    'Align foundational mathematics notation with AI/ML terminology and inspect aggregate lecture concept signals.',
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
