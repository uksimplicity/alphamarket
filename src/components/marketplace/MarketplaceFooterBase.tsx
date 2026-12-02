"use client";

import type { ReactElement, ReactNode } from "react";
import pageStyles from "@/app/page.module.css";
import styles from "./marketplaceFooter.module.css";

type LinkComponentProps = {
  href: string;
  className?: string;
  children: ReactNode;
};

export type LinkComponent = (props: LinkComponentProps) => ReactElement;

export default function MarketplaceFooterBase({ LinkComponent }: { LinkComponent: LinkComponent }) {
  return (
    <footer className={`${pageStyles.footer} ${styles.footer}`}>
      <div className={styles.inner}>
        <div className={styles.grid}>
          <div className={styles.brand}>
            <LinkComponent href="/" className={styles.brandName}>
              <span className={styles.brandMark}>α</span>
              <span>Alpha <small>Marketplace</small></span>
            </LinkComponent>
            <p>Discover great products and connect with sellers in a marketplace built for secure transactions.</p>
            <address>HSE OGOMBO TOWN AJAH, OGOMBO TOWN VIA LEKKI PENISULA, Ajah, Lagos State.</address>
            <a className={styles.phone} href="tel:+2347045168796">0704 516 8796</a>
            <a className={styles.email} href="mailto:info@thealphamarket.net">info@thealphamarket.net</a>
          </div>
          <nav className={styles.column} aria-label="Company">
            <h2>Company</h2>
            <LinkComponent href="/about">About us</LinkComponent>
          </nav>
          <div className={styles.column}>
            <h2>Explore</h2>
            <LinkComponent href="/">Browse marketplace</LinkComponent>
          </div>
          <div className={styles.column}>
            <h2>Shop on the go</h2>
            <div className={styles.qrBlock}>
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=https%3A%2F%2Falphamarket-weld.vercel.app%2F" alt="QR code for the Alpha Marketplace website" loading="lazy" />
              <p>Scan to visit Alpha Marketplace on your phone.</p>
            </div>
          </div>
        </div>
        <div className={styles.bottom}>
          <span>© {new Date().getFullYear()} Alpha Marketplace. All rights reserved.</span>
          <span>Connecting buyers and sellers.</span>
        </div>
      </div>
    </footer>
  );
}
