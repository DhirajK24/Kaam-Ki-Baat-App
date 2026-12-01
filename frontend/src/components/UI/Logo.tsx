export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-1.5 sm:gap-2.5 select-none shrink-0">
      <svg
        width="32"
        height="32"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0 sm:w-9 sm:h-9"
      >
        <rect width="64" height="64" rx="16" fill="#15803D" />
        <path
          d="M16 18C16 14.686 18.686 12 22 12H42C45.314 12 48 14.686 48 18V38C48 41.314 45.314 44 42 44H29L19 52V44H22C18.686 44 16 41.314 16 38V18Z"
          fill="#FFFFFF"
          fillOpacity="0.16"
        />
        <rect x="27" y="17" width="10" height="16" rx="5" fill="#FFFFFF" />
        <path
          d="M22 28C22 33.523 26.477 38 32 38C37.523 38 42 33.523 42 28"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path d="M32 38V44" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="23" y="45" width="18" height="6" rx="2.5" fill="#F59E0B" />
      </svg>
      {!compact && (
        <span className="hidden min-[355px]:inline text-sm sm:text-xl font-extrabold tracking-tight text-brand-primary">
          KaamKiBaat
        </span>
      )}
    </div>
  );
}
