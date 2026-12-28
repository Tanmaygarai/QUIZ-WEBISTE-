import React from 'react';

interface SectionAtmosphereProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Shared atmospheric backdrop for inner sections:
 * - Light sky-blue canvas with softly blended Indian Parliament & trees on the upper-right
 * - Layered sweeping blue wave ribbons curving behind the header
 * - Royal navy sweeping bottom wave edge
 * Adapts seamlessly for dark mode.
 */
export const SectionAtmosphere: React.FC<SectionAtmosphereProps> = ({
  children,
  className = '',
}) => {
  return (
    <div
      className={`relative min-h-[calc(100vh-120px)] overflow-x-clip bg-[linear-gradient(180deg,#F4F8FF_0%,#EBF3FF_34%,#F5F9FF_82%,#E7F0FF_100%)] dark:bg-[linear-gradient(180deg,#071429_0%,#0B1E3C_38%,#071429_100%)] ${className}`}
    >
      {/* Upper atmospheric backdrop with Indian Parliament & trees softly blended on the right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[250px] overflow-hidden sm:h-[295px] lg:h-[325px]"
      >
        <div className="absolute right-0 top-0 h-full w-full overflow-hidden sm:w-[70%] lg:w-[60%]">
          <img
            src="/assets/aistudio/hero-study-desk.jpg"
            alt=""
            className="absolute -right-[18%] top-0 h-[258%] w-auto max-w-none select-none object-cover opacity-80 sm:-right-[8%] lg:-right-[6%] dark:opacity-28"
          />
          {/* Left-to-right sky blend */}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#F4F8FF_0%,rgba(244,248,255,0.94)_20%,rgba(244,248,255,0.42)_48%,rgba(244,248,255,0.06)_78%,rgba(244,248,255,0.18)_100%)] dark:bg-[linear-gradient(90deg,#071429_0%,rgba(7,20,41,0.92)_24%,rgba(7,20,41,0.5)_56%,rgba(7,20,41,0.22)_100%)]" />
          {/* Soft bottom fade */}
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#EBF3FF_0%,rgba(235,243,255,0.58)_22%,transparent_54%)] dark:bg-[linear-gradient(0deg,#0B1E3C_0%,rgba(11,30,60,0.62)_24%,transparent_56%)]" />
        </div>

        {/* Soft atmospheric blue cloud arcs on upper-left sky */}
        <div className="absolute -left-24 -top-20 h-[280px] w-[520px] rounded-full bg-[#D9E8FF]/65 blur-2xl dark:bg-[#0B5ED7]/18" />
        <div className="absolute left-[18%] top-[12%] h-[180px] w-[360px] rounded-full bg-[#CFE2FF]/50 blur-3xl dark:bg-[#0B5ED7]/12" />
      </div>

      {/* Sweeping layered wave ribbons curving beneath the header behind cards */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 top-[140px] z-0 h-[170px] w-full sm:top-[155px] sm:h-[210px] lg:top-[160px] lg:h-[240px]"
      >
        <path
          d="M0,128 C220,52 460,152 760,104 C1040,58 1240,12 1440,54 L1440,240 L0,240 Z"
          className="fill-[#74AEFA]/32 dark:fill-[#0B5ED7]/18"
        />
        <path
          d="M0,152 C260,82 540,174 860,124 C1120,82 1280,26 1440,78 L1440,240 L0,240 Z"
          className="fill-[#3B82F6]/22 dark:fill-[#0B5ED7]/14"
        />
        <path
          d="M0,176 C290,118 600,192 940,148 C1170,118 1320,88 1440,118 L1440,240 L0,240 Z"
          className="fill-[#EAF2FF]/90 dark:fill-[#0B1E3C]/90"
        />
      </svg>

      {/* Main Page Content */}
      <div className="relative z-10">{children}</div>

      {/* Decorative royal navy sweeping bottom wave */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 86"
        preserveAspectRatio="none"
        className="pointer-events-none relative z-10 mt-8 block h-12 w-full sm:h-16"
      >
        <path
          d="M0,44 C320,8 620,76 980,34 C1180,10 1330,18 1440,38 L1440,86 L0,86 Z"
          className="fill-[#0B5ED7]/22 dark:fill-[#0B5ED7]/20"
        />
        <path
          d="M0,62 C360,26 700,82 1080,44 C1240,28 1360,34 1440,48 L1440,86 L0,86 Z"
          className="fill-[#06285C] dark:fill-[#03132B]"
        />
      </svg>
    </div>
  );
};
