import React from 'react';

export type ExamLogoKey =
  | 'ssc'
  | 'railway'
  | 'banking'
  | 'upsc'
  | 'psc'
  | 'police'
  | 'defence'
  | 'teaching'
  | 'wb'
  | 'computer'
  | 'more'
  | 'default';

export const resolveExamLogoKey = (id?: string, name?: string): ExamLogoKey => {
  const key = `${id || ''} ${name || ''}`.toLowerCase().trim();
  if (key === '+' || key.includes('more exam')) return 'more';
  if (key.includes('ssc')) return 'ssc';
  if (key.includes('railway') || key.includes('rail') || key.includes('rrb') || key === 'rly') {
    return 'railway';
  }
  if (key.includes('bank') || key.includes('ibps') || key === 'bnk') return 'banking';
  if (key.includes('upsc')) return 'upsc';
  if (key.includes('state psc') || key.includes('wbpsc') || key === 'psc') return 'psc';
  if (key.includes('police') || key.includes('wbp') || key === 'pol') return 'police';
  if (key.includes('defence') || key.includes('defense') || key === 'def') return 'defence';
  if (key.includes('teach') || key.includes('tet') || key === 'tch') return 'teaching';
  if (key.includes('west bengal') || key === 'wb' || key.includes('wbcs')) return 'wb';
  if (key.includes('computer') || key === 'cs' || key.includes('it')) return 'computer';
  return 'default';
};

interface ExamLogoBadgeProps {
  id?: string;
  name?: string;
  sizeClass?: string;
  imageUrl?: string;
  className?: string;
}

const SEAL_DOTS = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx * 30 * Math.PI) / 180;
  return {
    cx: +(32 + 27 * Math.cos(angle)).toFixed(2),
    cy: +(32 + 27 * Math.sin(angle)).toFixed(2),
  };
});

export const ExamLogoBadge: React.FC<ExamLogoBadgeProps> = ({
  id,
  name,
  sizeClass = 'h-14 w-14',
  imageUrl,
  className = '',
}) => {
  if (imageUrl) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#DCE8FA] bg-white p-1 shadow-xs ${sizeClass} ${className}`}
      >
        <img src={imageUrl} alt={name || id || 'Exam logo'} className="h-full w-full object-contain" />
      </span>
    );
  }

  const variant = resolveExamLogoKey(id, name);

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full shadow-[0_4px_12px_rgba(6,40,92,0.14)] transition-transform duration-200 group-hover:scale-105 ${sizeClass} ${className}`}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" fill="none">
        {variant === 'ssc' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#0B5ED7" />
            <circle cx="32" cy="32" r="28" fill="#06285C" stroke="#FFC928" strokeWidth="2" />
            {SEAL_DOTS.map((d, i) => (
              <circle key={i} cx={d.cx} cy={d.cy} r="0.9" fill="#FFC928" opacity="0.85" />
            ))}
            <circle cx="32" cy="32" r="22.5" fill="#EAF3FF" />
            {/* Crest Shield + Open Book */}
            <path
              d="M32 14 L44 19 V30 C44 38 38.5 43.2 32 45.8 C25.5 43.2 20 38 20 30 V19 Z"
              fill="#0B5ED7"
              stroke="#06285C"
              strokeWidth="1.2"
            />
            <path d="M25.5 25.5 Q29 24 32 26 Q35 24 38.5 25.5 V34 Q35 32.5 32 34.5 Q29 32.5 25.5 34 Z" fill="#FFFFFF" />
            <path d="M32 26 V34.5" stroke="#06285C" strokeWidth="1" />
            <circle cx="32" cy="20.5" r="2" fill="#FFC928" />
            {/* Bottom Ribbon */}
            <rect x="15" y="42" width="34" height="11" rx="5.5" fill="#FFC928" stroke="#06285C" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="900"
              fill="#06285C"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.5"
            >
              SSC
            </text>
          </>
        )}

        {variant === 'railway' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#B91C1C" />
            <circle cx="32" cy="32" r="28" fill="#881337" stroke="#FCD34D" strokeWidth="2" />
            <circle cx="32" cy="32" r="23" fill="#FFF1F2" stroke="#DC2626" strokeWidth="1.5" />
            {/* Spoked Wheel Accent */}
            <circle cx="32" cy="27" r="11" fill="none" stroke="#B91C1C" strokeWidth="1.4" strokeDasharray="3 2.5" />
            {/* Train Front Silhouette */}
            <rect x="24" y="18" width="16" height="16" rx="4" fill="#991B1B" />
            <rect x="26.5" y="21" width="11" height="5.5" rx="1.5" fill="#FEF08A" />
            <circle cx="28" cy="30" r="1.5" fill="#FFFFFF" />
            <circle cx="36" cy="30" r="1.5" fill="#FFFFFF" />
            <path d="M26 35 L21 40 M38 35 L43 40 M24 38 H40" stroke="#7F1D1D" strokeWidth="1.8" strokeLinecap="round" />
            {/* Stars */}
            <circle cx="15" cy="25" r="1.3" fill="#F59E0B" />
            <circle cx="49" cy="25" r="1.3" fill="#F59E0B" />
            {/* Bottom Ribbon */}
            <rect x="14" y="42" width="36" height="11" rx="5.5" fill="#DC2626" stroke="#FCD34D" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#FFFFFF"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.4"
            >
              RRB
            </text>
          </>
        )}

        {variant === 'banking' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#15803D" />
            <circle cx="32" cy="32" r="28" fill="#14532D" stroke="#FCD34D" strokeWidth="2" />
            <circle cx="32" cy="32" r="22.5" fill="#ECFDF5" />
            {/* Classical Bank Pillars */}
            <path d="M19 25 L32 16 L45 25 Z" fill="#15803D" />
            <circle cx="32" cy="22" r="1.8" fill="#FFC928" />
            <rect x="21" y="25" width="22" height="2.4" rx="1" fill="#14532D" />
            <rect x="23" y="27.4" width="3" height="9.5" fill="#16A34A" />
            <rect x="30.5" y="27.4" width="3" height="9.5" fill="#16A34A" />
            <rect x="38" y="27.4" width="3" height="9.5" fill="#16A34A" />
            <rect x="19" y="36.9" width="26" height="2.8" rx="1" fill="#14532D" />
            {/* Bottom Ribbon */}
            <rect x="13.5" y="42" width="37" height="11" rx="5.5" fill="#FFC928" stroke="#14532D" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="7.4"
              fontWeight="900"
              fill="#14532D"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.3"
            >
              BANK
            </text>
          </>
        )}

        {variant === 'upsc' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#5B21B6" />
            <circle cx="32" cy="32" r="28" fill="#3B0764" stroke="#FCD34D" strokeWidth="2" />
            {SEAL_DOTS.map((d, i) => (
              <circle key={i} cx={d.cx} cy={d.cy} r="0.9" fill="#FDE68A" />
            ))}
            <circle cx="32" cy="32" r="22.5" fill="#F5F3FF" />
            {/* Chakra-Inspired Emblem + Torch/Pillar */}
            <circle cx="32" cy="28" r="10.5" fill="none" stroke="#5B21B6" strokeWidth="2" />
            <circle cx="32" cy="28" r="3.2" fill="#D97706" />
            <path
              d="M32 17.5 V38.5 M21.5 28 H42.5 M24.6 20.6 L39.4 35.4 M39.4 20.6 L24.6 35.4"
              stroke="#6D28D9"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="32" cy="28" r="2.1" fill="#FCD34D" />
            {/* Bottom Ribbon */}
            <rect x="13" y="42" width="38" height="11" rx="5.5" fill="#5B21B6" stroke="#FCD34D" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="7.4"
              fontWeight="900"
              fill="#FFFFFF"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.4"
            >
              UPSC
            </text>
          </>
        )}

        {variant === 'psc' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#D97706" />
            <circle cx="32" cy="32" r="28" fill="#78350F" stroke="#FDE68A" strokeWidth="2" />
            {SEAL_DOTS.map((d, i) => (
              <circle key={i} cx={d.cx} cy={d.cy} r="1" fill="#FDE68A" />
            ))}
            <circle cx="32" cy="32" r="22.5" fill="#FFFBEB" />
            {/* State Crest Pillar & Star */}
            <path d="M22 36 L32 39 L42 36" fill="none" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
            <path
              d="M32 14 L34.6 20.2 L41 20.8 L36.1 25 L37.6 31.4 L32 28 L26.4 31.4 L27.9 25 L23 20.8 L29.4 20.2 Z"
              fill="#D97706"
              stroke="#78350F"
              strokeWidth="0.9"
            />
            <circle cx="32" cy="23.5" r="2.8" fill="#FFFBEB" />
            <circle cx="32" cy="23.5" r="1.4" fill="#06285C" />
            {/* Bottom Ribbon */}
            <rect x="14.5" y="42" width="35" height="11" rx="5.5" fill="#06285C" stroke="#FCD34D" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#FFC928"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.5"
            >
              PSC
            </text>
          </>
        )}

        {variant === 'police' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#0369A1" />
            <circle cx="32" cy="32" r="28" fill="#0C4A6E" stroke="#FCD34D" strokeWidth="2" />
            <circle cx="32" cy="32" r="22.5" fill="#E0F2FE" />
            {/* Shield Emblem */}
            <path
              d="M32 13 L45 18 V29.5 C45 37.5 39 42.5 32 45 C25 42.5 19 37.5 19 29.5 V18 Z"
              fill="#0C4A6E"
              stroke="#DC2626"
              strokeWidth="1.8"
            />
            <path
              d="M32 19 L34.2 24 L39.5 24.4 L35.5 28 L36.7 33.2 L32 30.4 L27.3 33.2 L28.5 28 L24.5 24.4 L29.8 24 Z"
              fill="#FFC928"
            />
            {/* Bottom Ribbon */}
            <rect x="14.5" y="42" width="35" height="11" rx="5.5" fill="#DC2626" stroke="#FCD34D" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#FFFFFF"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.4"
            >
              POL
            </text>
          </>
        )}

        {variant === 'defence' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#3F6212" />
            <circle cx="32" cy="32" r="28" fill="#1A2E05" stroke="#FCD34D" strokeWidth="2" />
            <circle cx="32" cy="32" r="22.5" fill="#ECFCCB" />
            {/* Winged Insignia + Star */}
            <path d="M13 28 Q21 21 32 25 Q43 21 51 28 Q42 30 32 35 Q22 30 13 28 Z" fill="#365314" />
            <path d="M16 28.5 Q23 24 32 27.5 Q41 24 48 28.5" fill="none" stroke="#FCD34D" strokeWidth="1.2" />
            <circle cx="32" cy="27.5" r="7" fill="#1A2E05" stroke="#FCD34D" strokeWidth="1.5" />
            <path
              d="M32 22 L33.5 25.5 L37.3 25.8 L34.4 28.3 L35.3 32 L32 30 L28.7 32 L29.6 28.3 L26.7 25.8 L30.5 25.5 Z"
              fill="#FFC928"
            />
            {/* Bottom Ribbon */}
            <rect x="14.5" y="42" width="35" height="11" rx="5.5" fill="#365314" stroke="#FCD34D" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#FDE68A"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.4"
            >
              DEF
            </text>
          </>
        )}

        {variant === 'teaching' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#BE185D" />
            <circle cx="32" cy="32" r="28" fill="#831843" stroke="#FDE68A" strokeWidth="2" />
            <circle cx="32" cy="32" r="22.5" fill="#FDF2F8" />
            {/* Graduation Cap + Book */}
            <path d="M32 16 L47 23 L32 30 L17 23 Z" fill="#9D174D" />
            <path d="M23 26.5 V33 C23 36.2 27.5 38.2 32 38.2 C36.5 38.2 41 36.2 41 33 V26.5 L32 30.8 Z" fill="#BE185D" />
            <path d="M44 24.5 V33" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="44" cy="34" r="1.8" fill="#F59E0B" />
            {/* Bottom Ribbon */}
            <rect x="14.5" y="42" width="35" height="11" rx="5.5" fill="#831843" stroke="#FDE68A" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#FFFFFF"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.4"
            >
              TET
            </text>
          </>
        )}

        {variant === 'wb' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#EA580C" />
            <circle cx="32" cy="32" r="28" fill="#06285C" stroke="#FFC928" strokeWidth="2" />
            <circle cx="32" cy="32" r="22.5" fill="#FFF7ED" />
            {/* Rising Sun & Bengal Wave Crest */}
            <path d="M18 32 A14 14 0 0 1 46 32 Z" fill="#FB923C" />
            <circle cx="32" cy="27" r="5" fill="#FFC928" />
            <path d="M14 33 Q23 28 32 33 Q41 38 50 33 L48 39 H16 Z" fill="#0B5ED7" />
            <path d="M16 36 Q24 32 32 36 Q40 40 48 36" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />
            {/* Bottom Ribbon */}
            <rect x="15" y="42" width="34" height="11" rx="5.5" fill="#EA580C" stroke="#FFC928" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#FFFFFF"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.6"
            >
              WB
            </text>
          </>
        )}

        {variant === 'computer' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#0284C7" />
            <circle cx="32" cy="32" r="28" fill="#06285C" stroke="#38BDF8" strokeWidth="2" />
            <circle cx="32" cy="32" r="22.5" fill="#E0F2FE" />
            {/* Monitor + Code Symbol */}
            <rect x="18" y="17" width="28" height="19" rx="3" fill="#06285C" />
            <rect x="20.5" y="19.5" width="23" height="13.5" rx="1.5" fill="#0EA5E9" />
            <path d="M27.5 23.5 L24 26.2 L27.5 29 M36.5 23.5 L40 26.2 L36.5 29 M33.2 22.5 L30.8 30" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 36 H36 L38 39.5 H26 Z" fill="#06285C" />
            {/* Bottom Ribbon */}
            <rect x="16" y="42" width="32" height="11" rx="5.5" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.2" />
            <text
              x="32"
              y="50.5"
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#FFFFFF"
              fontFamily="system-ui, sans-serif"
              letterSpacing="0.6"
            >
              CS
            </text>
          </>
        )}

        {variant === 'more' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#EAF3FF" stroke="#0B63F6" strokeWidth="2" />
            <circle cx="32" cy="32" r="23" fill="#DCEEFF" />
            <path d="M32 21 V43 M21 32 H43" stroke="#0B63F6" strokeWidth="4.2" strokeLinecap="round" />
          </>
        )}

        {variant === 'default' && (
          <>
            <circle cx="32" cy="32" r="31" fill="#0B5ED7" />
            <circle cx="32" cy="32" r="28" fill="#06285C" stroke="#FFC928" strokeWidth="2" />
            <circle cx="32" cy="32" r="22.5" fill="#EAF3FF" />
            <path
              d="M32 15 L44 21 V31 C44 37.5 39 42 32 44.5 C25 42 20 37.5 20 31 V21 Z"
              fill="#0B5ED7"
            />
            <text
              x="32"
              y="34"
              textAnchor="middle"
              fontSize="11"
              fontWeight="900"
              fill="#FFC928"
              fontFamily="system-ui, sans-serif"
            >
              {(name || id || 'EX').slice(0, 3).toUpperCase()}
            </text>
          </>
        )}
      </svg>
    </span>
  );
};
