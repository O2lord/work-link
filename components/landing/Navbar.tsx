import Link from "next/link";
import DashboardOrGetStarted from "@/components/DashboardOrGetStarted";

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between py-5 border-b border-black/10">
      <Link
        href="/"
        className="font-syne font-extrabold text-[17px] tracking-tight text-foreground no-underline"
      >
        Work<span className="text-gold">Link</span>
      </Link>
      <div className="flex items-center gap-6">
        <a href="#how-it-works" className="text-[13px] text-foreground-muted no-underline font-normal hidden sm:block">
          How it works
        </a>
        <a href="#for-owners" className="text-[13px] text-foreground-muted no-underline font-normal hidden sm:block">
          For owners
        </a>
        <a href="#for-workers" className="text-[13px] text-foreground-muted no-underline font-normal hidden sm:block">
          For workers
        </a>
        <DashboardOrGetStarted />
      </div>
    </nav>
  );
}