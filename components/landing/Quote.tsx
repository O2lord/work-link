export default function Quote() {
  return (
    <div className="bg-gold-light rounded-xl px-8 py-7 mb-[72px]">
      <p className="font-syne text-[19px] font-semibold leading-[1.45] text-foreground mb-[18px] tracking-[-0.3px]">
        &ldquo;My account was just sitting idle. WorkLink matched me with a worker within days —
        now it runs daily and I see exactly what&apos;s happening every evening.&rdquo;
      </p>
      <div className="flex items-center gap-3">
        <div className="w-[38px] h-[38px] rounded-full bg-gold flex items-center justify-center font-syne font-bold text-[13px] text-white shrink-0">
          AO
        </div>
        <div>
          <div className="text-[13px] font-medium text-foreground">Adaeze O.</div>
          <div className="text-[11px] text-foreground-muted">Account owner · joined 2024</div>
        </div>
      </div>
    </div>
  );
}