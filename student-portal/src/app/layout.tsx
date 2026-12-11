import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MATH to ML — Student Learning Portal',
  description:
    'Interactive mathematics-to-machine-learning study portal featuring capability assessment, math-to-code X-Rays, adaptive Groq AI tutoring, and mastery quizzes.',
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
