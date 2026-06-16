export default function Footer() {
  return (
    <footer className="flex justify-between items-center flex-wrap gap-3 py-5 border-t border-black/[0.08]">
      <div className="font-syne font-bold text-[14px]">
        Work<span className="text-gold">Link</span>
      </div>
      <div className="flex gap-[18px]">
        <a href="#" className="text-[12px] text-foreground-muted no-underline">Privacy</a>
        <a href="#" className="text-[12px] text-foreground-muted no-underline">Terms</a>
        <a href="#" className="text-[12px] text-foreground-muted no-underline">Contact</a>
      </div>
    </footer>
  );
}