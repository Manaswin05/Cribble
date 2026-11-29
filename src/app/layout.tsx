/* ═══════════════════════════════════════════════════════════════════
   Root Layout — Next.js App Router
   ═══════════════════════════════════════════════════════════════════ */
import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cribble 2.0 — All-in-One Creative Studio',
  description: 'Canva-grade vector canvas, photo, video & audio editing with user-owned AI & Web3 freedom.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface-50 text-surface-900 font-sans antialiased">
        {children}
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
