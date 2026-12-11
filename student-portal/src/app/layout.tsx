import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Math-to-ML Bridge — Adaptive Math for Machine Learning',
  description:
    'Interactive mathematics-to-machine-learning learning portal with adaptive knowledge profiling, math-to-code X-Rays, simulations, and independent concept checks.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F5F8FF] text-[#0F172A] font-sans selection:bg-blue-100 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
