import { ReactNode } from 'react';
import { Header } from './Header';
import { TickerBar } from './TickerBar';
import styles from './Layout.module.css';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className={styles.layout}>
      <TickerBar />
      <Header />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
