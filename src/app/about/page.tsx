import Link from "next/link";
import MarketplaceHeaderNext from "@/components/marketplace/MarketplaceHeaderNext";
import MarketplaceFooterNext from "@/components/marketplace/MarketplaceFooterNext";
import styles from "./page.module.css";

export const metadata = {
  title: "About Us | Alpha Marketplace",
  description: "Discover how Alpha Marketplace brings secure shopping, verified merchants and dedicated delivery together.",
};

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}><MarketplaceHeaderNext /></div>
      <main className={styles.main}>
        <p className={styles.eyebrow}>ABOUT ALPHA MARKETPLACE</p>
        <h1>Built to Make Online Shopping Safe, Fast, and Effortless.</h1>
        <p className={styles.intro}>
          Alpha Marketplace connects verified merchants with everyday shoppers through an escrow-protected platform—powered end-to-end by our own dedicated internal dispatch fleet.
        </p>
        <section className={styles.story}>
          <p className={styles.eyebrow}>OUR STORY &amp; MISSION</p>
          <h2>Closing the Trust Gap in Digital Commerce</h2>
          <p>Shopping online shouldn’t feel like a gamble. For too long, buyers have worried about receiving subpar items or dealing with delayed third-party couriers, while legitimate vendors struggle with rejected deliveries and unreliable logistics.</p>
          <p>We founded Alpha Marketplace, a proud vertical of Alpha Company Limited, to fix both sides of the equation. By combining a vetted digital marketplace with secure escrow protection and our own in-house delivery network, we control the entire shopping experience from checkout to doorstep.</p>
        </section>
        <div className={styles.cards}>
          <section><h2>Our Mission</h2><p>To build the most trusted digital commerce ecosystem where buyers shop with 100% confidence and merchants scale without logistics headaches.</p></section>
          <section><h2>Our Vision</h2><p>To set the gold standard for secure e-commerce and last-mile fulfillment across every neighborhood we serve.</p></section>
        </div>
        <section className={styles.advantage}>
          <p className={styles.eyebrow}>THE ALPHA ADVANTAGE</p>
          <h2>What Sets Us Apart</h2>
          <div className={styles.cards}>
            <section><span className={styles.number}>01</span><h3>Escrow-Protected Transactions</h3><p>Your money stays safe until you get what you paid for. When you place an order on Alpha Marketplace, your payment is held securely in escrow and released to the vendor only after your sealed package arrives and you confirm delivery with your unique verification code.</p></section>
            <section><span className={styles.number}>02</span><h3>Dedicated Internal Ride &amp; Delivery Fleet</h3><p>We don’t leave your orders to chance. Unlike traditional marketplaces that rely entirely on fragmented third-party couriers, Alpha Marketplace operates a dedicated internal dispatch fleet. Our trained riders handle pickups directly from verified vendors, ensuring careful handling, predictable delivery windows, and live order tracking.</p></section>
            <section><span className={styles.number}>03</span><h3>Verified Vendors, Authentic Products</h3><p>Every merchant on our platform goes through a strict verification process before listing a single item. Whether you are shopping for daily essentials, electronics, fashion, or household goods, you know exactly who you are buying from.</p></section>
            <section><span className={styles.number}>04</span><h3>Built for Merchant Growth</h3><p>We give businesses more than just a digital storefront—we give them infrastructure. Vendors gain immediate access to active buyers, automated order management, transparent settlements, and built-in last-mile delivery so they can focus on inventory and growth.</p></section>
          </div>
        </section>
        <section className={styles.closing}>
          <h2>Experience Commerce the Way It Should Be.</h2>
          <p>Whether you’re shopping for essentials or scaling your retail business, Alpha Marketplace delivers trust at every step.</p>
          <Link className={styles.link} href="/">Explore the marketplace <span aria-hidden="true">→</span></Link>
        </section>
      </main>
      <MarketplaceFooterNext />
    </div>
  );
}
