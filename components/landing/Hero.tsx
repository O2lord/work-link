import Link from "next/link";

export default function Hero() {
  return (
    <section className="py-20 pb-16 max-w-[720px]">
      {/* Eyebrow */}
      <div className="inline-flex items-center gap-2 bg-gold-light text-gold-dark text-[11px] font-medium font-syne tracking-[0.08em] uppercase px-3 py-[5px] rounded-full mb-5">
        <span className="w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
        Account management, simplified
      </div>

      {/* Heading */}
      <h1 className="font-syne font-extrabold text-[58px] sm:text-[38px] leading-[1.06] tracking-[-2px] sm:tracking-[-1px] text-foreground mb-5">
        Your accounts,<br />run by{" "}
        <em className="not-italic text-gold">trusted</em><br />people.
      </h1>

      {/* Subheading */}
      <p className="text-[17px] leading-[1.7] text-foreground-muted max-w-[520px] font-light mb-9">
        WorkLink connects account owners with skilled, vetted workers who handle daily
        operations on their behalf — so your accounts stay active and earning, hands-free.
      </p>
    </section>
  );
}