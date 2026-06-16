import Link from "next/link";

export default function CTA() {
  return (
    <div className="bg-surface border border-black/10 rounded-2xl px-8 py-10 text-center mb-10 sm:px-5 sm:py-8">
      <div className="font-syne text-[11px] font-semibold tracking-[0.1em] uppercase text-gold mb-2.5">
        Ready to start?
      </div>
      <h2 className="font-syne font-bold text-[28px] leading-[1.15] tracking-[-0.5px] mb-3">
        Join WorkLink today
      </h2>
      <p className="text-[14px] text-foreground-muted font-light leading-[1.6] mb-7 max-w-[400px] mx-auto">
        Whether you want your account managed or you&apos;re looking for steady work,
        sign-up takes less than 5 minutes.
      </p>
      <div className="flex gap-2.5 justify-center flex-wrap">
        <Link
          href="/signup?role=owner"
          className="inline-flex items-center gap-2 bg-foreground text-white px-[30px] py-[14px] rounded-lg font-medium text-[14px] no-underline"
        >
          <i className="ti ti-arrow-right" aria-hidden="true" />
          I&apos;m an account owner
        </Link>
        <Link
          href="/signup?role=worker"
          className="inline-flex items-center gap-2 bg-transparent text-foreground border border-black/25 px-[30px] py-[14px] rounded-lg font-normal text-[14px] no-underline hover:bg-surface-slate transition-colors"
        >
          <i className="ti ti-briefcase" aria-hidden="true" />
          Apply as a worker
        </Link>
      </div>
    </div>
  );
}