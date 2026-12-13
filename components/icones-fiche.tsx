export function IconeType({ type }: { type: string | null }) {
  const cle = type === "institution" ? "organisation" : (type ?? "lieu");
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-entite" aria-hidden>
      {cle === "personne" ? <Personne /> : cle === "peuple" ? <Peuple /> : cle === "organisation" ? <Organisation /> : <Lieu />}
    </span>
  );
}

export function IconeDimension({ code }: { code: string }) {
  return (
    <span className="inline-flex h-3.5 w-3.5" aria-hidden>
      {code === "militaire" ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><path d="M2 13 L8 2 L14 13 Z M8 6.2 L5.2 11.5 H10.8 Z" /></svg>
      ) : code === "politique" ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><path d="M2 13h12v1.5H2zM3 12V7h2v5H3zm4 0V5h2v7H7zm4 0V8h2v4h-2zM1.5 6.2 8 2l6.5 4.2v.8H1.5z" /></svg>
      ) : code === "culturelle" ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><path d="M3 2.5h7.2A2.8 2.8 0 0 1 13 5.3V14H4.5A1.5 1.5 0 0 1 3 12.5zM4.5 4v8.2h7V5.3c0-.7-.6-1.3-1.3-1.3z" /></svg>
      ) : code === "scientifique" ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><path d="M6 1.5h4V3H9v3.1l3.2 5.2A2.2 2.2 0 0 1 10.3 14.5H5.7a2.2 2.2 0 0 1-1.9-3.2L7 6.1V3H6z" /></svg>
      ) : code === "economique" ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><circle cx="8" cy="8" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8 4.2v7.6M6.2 6.2c.4-.6 1-.9 1.8-.9 1.1 0 1.8.5 1.8 1.4S9.2 8.2 8 8.2 6.2 8.8 6.2 9.8s.8 1.5 1.9 1.5c.8 0 1.4-.3 1.8-.8" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>
      ) : (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><path d="M8 1.6 9.4 6h4.2l-3.4 2.6 1.3 4.3L8 10.4 4.5 12.9l1.3-4.3L2.4 6h4.2z" /></svg>
      )}
    </span>
  );
}

function Personne() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 19.2c1.2-3 3.5-4.5 6.5-4.5s5.3 1.5 6.5 4.5" />
    </svg>
  );
}

function Peuple() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <circle cx="8" cy="9" r="2.4" />
      <circle cx="16" cy="9" r="2.4" />
      <path d="M3.8 18.5c.7-2.4 2.2-3.6 4.2-3.6s3.5 1.2 4.2 3.6M11.8 18.5c.7-2.4 2.2-3.6 4.2-3.6s3.5 1.2 4.2 3.6" />
    </svg>
  );
}

function Organisation() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <path d="M3 19.5h18V21H3zM5 18V11h2.4v7H5zm5.8 0V9.5h2.4V18h-2.4zM16.6 18V12H19v6h-2.4zM2 9.5 12 3l10 6.5V11H2z" />
    </svg>
  );
}

function Lieu() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
      <path d="M12 2.8a6.2 6.2 0 0 0-6.2 6.2c0 4.6 6.2 12.2 6.2 12.2s6.2-7.6 6.2-12.2A6.2 6.2 0 0 0 12 2.8zm0 8.4a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4z" />
    </svg>
  );
}
