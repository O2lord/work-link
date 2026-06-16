const items = [
  { icon: "ti-shield-check", label: "Admin-verified workers" },
  { icon: "ti-calendar-check", label: "Weekly Wednesday payouts" },
  { icon: "ti-eye", label: "Daily activity logs" },
  { icon: "ti-lock", label: "Secure & transparent" },
];

export default function TrustBar() {
  return (
    <div className="flex gap-8 flex-wrap py-5 border-t border-b border-black/[0.08] mb-20">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2 text-[13px] text-foreground-muted">
          <i className={`ti ${item.icon} text-emerald text-[15px]`} aria-hidden="true" />
          {item.label}
        </div>
      ))}
    </div>
  );
}