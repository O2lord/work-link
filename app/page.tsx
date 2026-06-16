import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import TrustBar from "@/components/landing/TrustBar";
import HowItWorks from "@/components/landing/HowItWorks";
import WhoItsFor from "@/components/landing/WhoItsFor";
import Earnings from "@/components/landing/Earnings";
import Testimonials from "@/components/landing/Testimonials";
import CTA from "@/components/landing/Cta";
import Footer from "@/components/landing/Footer";

export default function LandingPage() {
  return (
    <div className="font-dm-sans bg-background text-foreground min-h-screen">
      <div className="w-full max-w-[1100px] mx-auto px-10 sm:px-5">
        <Navbar />
        <Hero />
        <TrustBar />
        <HowItWorks />
        <WhoItsFor />
        <Earnings />
        <Testimonials />
        <CTA />
        <Footer />
      </div>
    </div>
  );
}