const ownerPerks = [
  "40% of weekly gross earnings",
  "Real-time daily log visibility",
  "Weekly disbursements, no chasing",
  "Dispute resolution support",
];

const workerPerks = [
  "Competitive hourly rate contracts",
  "Clear daily task structure",
  "Guaranteed Wednesday payouts",
  "Protected by platform oversight",
];

export default function WhoItsFor() {
  return (
    <section className="mb-20" id="for-owners">
      <div className="font-syne text-[11px] font-semibold tracking-[0.1em] uppercase text-gold mb-2.5">
        Who it&apos;s for
      </div>
      <h2 className="font-syne font-bold text-[36px] sm:text-[28px] leading-[1.15] tracking-[-0.5px] mb-3.5">
        Two sides,<br />one platform
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-1 gap-3" id="for-workers">
        {/* Owner card */}
        <div className="bg-surface border border-black/10 border-t-[3px] border-t-gold rounded-xl p-6">
          <div className="font-syne text-[11px] font-bold tracking-[0.08em] uppercase text-gold-dark mb-2.5">
            Account owner
          </div>
          <div className="font-syne font-bold text-[18px] mb-2.5">Hands-free earnings</div>
          <p className="text-[13px] text-foreground-muted leading-[1.65] font-light mb-[18px]">
            You own the account. We find someone to run it. You earn a 40% cut of all weekly
            revenue — without lifting a finger.
          </p>
          <ul className="flex flex-col gap-2">
            {ownerPerks.map((perk) => (
              <li key={perk} className="flex items-start gap-2 text-[12px] text-foreground-muted">
                <i className="ti ti-check text-gold text-[14px] mt-px shrink-0" aria-hidden="true" />
                {perk}
              </li>
            ))}
          </ul>
        </div>

        {/* Worker card */}
        <div className="bg-surface border border-black/10 border-t-[3px] border-t-emerald rounded-xl p-6">
          <div className="font-syne text-[11px] font-bold tracking-[0.08em] uppercase text-emerald mb-2.5">
            Worker
          </div>
          <div className="font-syne font-bold text-[18px] mb-2.5">Structured, paid work</div>
          <p className="text-[13px] text-foreground-muted leading-[1.65] font-light mb-[18px]">
            You do the work, we handle the admin. Operate assigned accounts professionally
            and get paid reliably on a fixed weekly schedule.
          </p>
          <ul className="flex flex-col gap-2">
            {workerPerks.map((perk) => (
              <li key={perk} className="flex items-start gap-2 text-[12px] text-foreground-muted">
                <i className="ti ti-check text-emerald text-[14px] mt-px shrink-0" aria-hidden="true" />
                {perk}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}