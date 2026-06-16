const steps = [
  {
    n: "1",
    title: "Sign up & describe your account",
    desc: "Tell us about the account you need managed — the platform, what tasks need doing, and your weekly expectations. Our team reviews and approves your profile.",
  },
  {
    n: "2",
    title: "Get matched with a trusted worker",
    desc: "Our admin team pairs you with a verified worker whose skills fit your account type. A contract is set up automatically with clear payment terms.",
  },
  {
    n: "3",
    title: "Track daily activity in real-time",
    desc: "Your worker submits a log at the end of each session. You see every update live — tasks done, hours logged, nothing hidden.",
  },
  {
    n: "4",
    title: "Get paid every Wednesday",
    desc: "Earnings are calculated and disbursed weekly. Your share arrives on schedule with a full payment history always accessible from your dashboard.",
  },
];

export default function HowItWorks() {
  return (
    <section className="mb-20" id="how-it-works">
      <div className="font-syne text-[11px] font-semibold tracking-[0.1em] uppercase text-gold mb-2.5">
        How it works
      </div>
      <h2 className="font-syne font-bold text-[36px] sm:text-[28px] leading-[1.15] tracking-[-0.5px] mb-3.5">
        Simple from signup<br />to payout
      </h2>
      <p className="text-[15px] text-foreground-muted font-light leading-[1.7] mb-9 max-w-[560px]">
        Every step is handled — from matching you with the right worker to making sure
        earnings land on time.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-1 gap-x-12">
        {steps.map((step) => (
          <div
            key={step.n}
            className="grid grid-cols-[48px_1fr] gap-x-5 py-6 border-b border-black/[0.07] last:border-b-0"
          >
            <div className="w-9 h-9 rounded-full bg-gold-light text-gold-dark font-syne font-bold text-[14px] flex items-center justify-center shrink-0 mt-0.5">
              {step.n}
            </div>
            <div>
              <div className="font-syne font-semibold text-[15px] mb-1.5">{step.title}</div>
              <p className="text-[13px] text-foreground-muted leading-[1.65] font-light">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}