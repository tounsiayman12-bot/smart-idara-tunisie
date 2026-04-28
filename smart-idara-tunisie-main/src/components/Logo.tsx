import logo from "@/assets/smart-idara-logo.png";

export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return <img src={logo} alt="Smart Idara" className={className} />;
}

export function LogoWithText({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Logo className="h-9 w-9 rounded" />
      <div className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-tight">Smart Idara</span>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
          LegalTech
        </span>
      </div>
    </div>
  );
}
