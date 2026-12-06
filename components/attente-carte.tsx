/** Indicateur posé sur la carte, sans prendre de place dans le texte. */
export function AttenteCarte({ className = "h-full min-h-[16rem]" }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-[#e7e2da] ${className}`} role="status" aria-live="polite">
      <p className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-carte/90 px-3 py-1 text-xs text-mute shadow-sm">
        Chargement de la carte…
      </p>
    </div>
  );
}
