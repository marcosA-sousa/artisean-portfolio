import Header from "@/components/store/Header";
import Hero from "@/components/store/Hero";
import ProductGrid from "@/components/store/ProductGrid";
import CartSidebar from "@/components/store/CartSidebar";
import Footer from "@/components/store/Footer";
import WhatsAppFloat, { BottomNav } from "@/components/store/FloatingElements";
import AnalyticsTracker from "@/components/store/AnalyticsTracker";

export default function Home() {
  return (
    <div className="min-h-screen bg-cream">
      <AnalyticsTracker />
      <Header />
      <main className="pt-16 pb-16 md:pb-0">
        <Hero />
        <ProductGrid />
      </main>
      <Footer />
      <CartSidebar />
      <WhatsAppFloat />
      <BottomNav />
    </div>
  );
}
