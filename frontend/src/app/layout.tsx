import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DIE Hub — Anos Iniciais | SEDUC Feira de Santana',
  description:
    'Plataforma de organização de demandas, escolas, contatos e base de conhecimento para técnico da DIE.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
