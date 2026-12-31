export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none vs-logo-group">
      <div className="relative shrink-0">
        <svg
          width="30"
          height="30"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="transition-transform duration-200 group-hover:scale-105"
          aria-label="VigiSense AI Logo"
        >
          <defs>
            <linearGradient id="vsLogoBg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14B8A6" />
              <stop offset="100%" stopColor="#0F766E" />
            </linearGradient>
            <linearGradient id="vsShieldStroke" x1="18" y1="6" x2="18" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#CCFBF1" />
            </linearGradient>
          </defs>
          <rect width="36" height="36" rx="9" fill="#0B131E" stroke="rgba(45,212,191,0.4)" strokeWidth="1.2" />
          <path
            d="M18 7.5L26.5 11.2V17.5C26.5 22.8 22.8 27.3 18 28.8C13.2 27.3 9.5 22.8 9.5 17.5V11.2L18 7.5Z"
            fill="url(#vsLogoBg)"
            fillOpacity="0.16"
            stroke="url(#vsShieldStroke)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            className="vs-logo-pulse"
            d="M12.5 18.2H15.2L16.7 14.4L18.9 21.8L20.6 18.2H23.5"
            stroke="#2DD4BF"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-[14px] font-semibold tracking-tight text-slate-100 flex items-center gap-1">
            VigiSense
            <span className="text-[10px] font-mono font-semibold text-teal-300 px-1.5 py-0.5 rounded bg-teal-500/12 border border-teal-400/25">
              AI
            </span>
          </span>
          <span className="text-[9.5px] font-mono text-slate-500 tracking-[0.14em] uppercase mt-1">
            Safety Intelligence
          </span>
        </div>
      )}
    </div>
  );
}
