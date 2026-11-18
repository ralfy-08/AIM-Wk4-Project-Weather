import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SawitRain AI — Palm Oil Rainfall & Yield Risk Monitor',
  description:
    'Regional rainfall anomaly intelligence and AI agronomic supply-risk memos across 9 Indonesian and Malaysian oil palm belts.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}