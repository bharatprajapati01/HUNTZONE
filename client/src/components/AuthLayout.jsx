export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="tac-bg grid-overlay safe-top safe-bottom relative flex min-h-full flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-10">
        <div className="mb-8 text-center">
          <p className="font-display text-xs tracking-[0.3em] text-safe">HIDE. HUNT. SURVIVE.</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-wide">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
