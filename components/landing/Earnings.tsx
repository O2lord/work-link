export default function Earnings() {
  return (
    <section className="mb-20">
      <div className="font-syne text-[11px] font-semibold tracking-[0.1em] uppercase text-gold mb-2.5">
        Earnings
      </div>
      <div className="bg-foreground text-white rounded-2xl p-8 pb-7 sm:p-5">
        {/* Headline */}
        <div className="font-syne font-bold text-[24px] leading-[1.25] mb-2">
          You keep <span className="text-gold">40%</span> of everything<br />your account earns.
        </div>
        <p className="text-[14px] text-white/55 font-light leading-[1.6] mb-7 max-w-[420px]">
          The remaining 60% covers your worker&apos;s pay and platform operations. Every payout
          is fully logged and auditable.
        </p>

        {/* Split bar */}
        <div className="flex items-stretch rounded-xl overflow-hidden h-16 mb-5">
          <div className="flex flex-col justify-center px-4 bg-gold" style={{ flex: 40 }}>
            <div className="font-syne font-extrabold text-[22px] text-foreground leading-none mb-[3px]">40%</div>
            <div className="text-[11px] font-medium text-foreground/65 tracking-[0.04em]">Your share</div>
          </div>
          <div className="flex flex-col justify-center px-4 bg-white/[0.12]" style={{ flex: 60 }}>
            <div className="font-syne font-extrabold text-[22px] text-white leading-none mb-[3px]">60%</div>
            <div className="text-[11px] font-medium text-white/55 tracking-[0.04em]">Worker + platform</div>
          </div>
        </div>

        {/* Note */}
        <div className="text-[11px] text-white/35 leading-[1.6] pt-[18px] border-t border-white/[0.08]">
          Disbursed every Wednesday. Full payment history available on your dashboard.
          Platform fee covers matching, oversight, and dispute handling.
        </div>
      </div>
    </section>
  );
}