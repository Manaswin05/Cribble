/* ═══════════════════════════════════════════════════════════════════
   Root Layout — Next.js App Router
   ═══════════════════════════════════════════════════════════════════ */
import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cribble 2.0 — All-in-One Creative Studio',
  description: 'Canva-grade vector canvas, photo, video & audio editing with user-owned AI & Web3 freedom.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 dark:bg-[#0B0D14] text-slate-900 dark:text-white font-sans antialiased transition-colors duration-200">
        <ThemeProvider>
          {children}
          <Toaster position="bottom-right" richColors closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
