export function TitleLockup() {
  return (
    <div className="flex flex-col items-center gap-2 sm:gap-2.5 select-none">
      {/* Carved sanctuary crest with polarity horns, leaf sprigs & sun-seed crystal */}
      <svg
        width="104"
        height="72"
        viewBox="0 0 104 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="drop-shadow-[0_10px_22px_rgba(4,12,10,0.72)]"
      >
        <defs>
          <linearGradient id="mm-crest-gold" x1="20" y1="8" x2="84" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE9A8" />
            <stop offset="50%" stopColor="#D7B164" />
            <stop offset="100%" stopColor="#8E6C34" />
          </linearGradient>
          <linearGradient id="mm-horn-pull" x1="12" y1="14" x2="38" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A6FFDF" />
            <stop offset="55%" stopColor="#2EE6A6" />
            <stop offset="100%" stopColor="#147A5E" />
          </linearGradient>
          <linearGradient id="mm-horn-push" x1="92" y1="14" x2="66" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE0C8" />
            <stop offset="55%" stopColor="#FF7B47" />
            <stop offset="100%" stopColor="#9C391D" />
          </linearGradient>
          <radialGradient id="mm-core-glow" cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor="#FFFBE0" />
            <stop offset="48%" stopColor="#FFD166" />
            <stop offset="100%" stopColor="#C97E22" />
          </radialGradient>
        </defs>

        {/* Botanical leaf sprigs cradling the crest */}
        <path
          d="M27 54C19 52 14 46 13 39C20 40 25 45 27 54Z"
          fill="#265A48"
          stroke="#67A88D"
          strokeWidth="1.1"
        />
        <path
          d="M77 54C85 52 90 46 91 39C84 40 79 45 77 54Z"
          fill="#265A48"
          stroke="#67A88D"
          strokeWidth="1.1"
        />
        <path
          d="M35 60C28 61 23 59 19 54C26 53 31 55 35 60Z"
          fill="#1D4739"
          stroke="#4F8A72"
          strokeWidth="1"
        />
        <path
          d="M69 60C76 61 81 59 85 54C78 53 73 55 69 60Z"
          fill="#1D4739"
          stroke="#4F8A72"
          strokeWidth="1"
        />

        {/* Carved bronze outer diamond halo */}
        <path
          d="M52 7L76 34L52 63L28 34L52 7Z"
          fill="#0D221D"
          stroke="url(#mm-crest-gold)"
          strokeWidth="2.2"
        />

        {/* Left PULL crescent horn */}
        <path
          d="M41 16C26 17 17 26 17 36C17 45 24 52 35 54C29 48 26 42 26 35C26 27 32 20 41 16Z"
          fill="url(#mm-horn-pull)"
          stroke="#0A1D18"
          strokeWidth="1.5"
        />
        {/* Right PUSH crescent horn */}
        <path
          d="M63 16C78 17 87 26 87 36C87 45 80 52 69 54C75 48 78 42 78 35C78 27 72 20 63 16Z"
          fill="url(#mm-horn-push)"
          stroke="#0A1D18"
          strokeWidth="1.5"
        />

        {/* Embedded golden sun-seed crystal */}
        <path
          d="M52 17L64 34L52 53L40 34L52 17Z"
          fill="url(#mm-core-glow)"
          stroke="url(#mm-crest-gold)"
          strokeWidth="2"
        />
        <path d="M52 19L58 33L52 44L46 33L52 19Z" fill="#FFF7D6" opacity="0.58" />
        <circle cx="49" cy="29" r="2" fill="#FFFFFF" opacity="0.9" />

        {/* Subtle polarity glyphs beside the horns */}
        <path d="M31 35H36" stroke="#081A16" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M68 35H73M70.5 32.5V37.5" stroke="#2D120A" strokeWidth="2.1" strokeLinecap="round" />
      </svg>

      {/* Sculptural warm ivory-gold Fraunces wordmark */}
      <svg
        viewBox="0 0 600 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Magnet Mayhem"
        className="w-[min(90vw,540px)] h-auto drop-shadow-[0_10px_24px_rgba(3,10,8,0.86)]"
      >
        <defs>
          <linearGradient id="mm-title-cream" x1="0" y1="8" x2="0" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFBEF" />
            <stop offset="55%" stopColor="#F4E7C3" />
            <stop offset="100%" stopColor="#CFA75A" />
          </linearGradient>
          <linearGradient id="mm-title-jade" x1="120" y1="56" x2="480" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B8FFE4" />
            <stop offset="50%" stopColor="#FFF6DF" />
            <stop offset="100%" stopColor="#FFD2B5" />
          </linearGradient>
          <linearGradient id="mm-rule-left" x1="76" y1="0" x2="152" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2EE6A6" stopOpacity="0" />
            <stop offset="100%" stopColor="#2EE6A6" />
          </linearGradient>
          <linearGradient id="mm-rule-right" x1="448" y1="0" x2="524" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF7B47" />
            <stop offset="100%" stopColor="#FF7B47" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Deep carved stone shadow offset */}
        <text
          x="300"
          y="48"
          textAnchor="middle"
          fontFamily="Fraunces, Georgia, serif"
          fontWeight="800"
          fontSize="48"
          letterSpacing="5.5"
          fill="#061411"
          opacity="0.9"
          stroke="#061411"
          strokeWidth="8"
          strokeLinejoin="round"
        >
          MAGNET
        </text>
        <text
          x="300"
          y="99"
          textAnchor="middle"
          fontFamily="Fraunces, Georgia, serif"
          fontWeight="800"
          fontSize="55"
          letterSpacing="3.5"
          fill="#061411"
          opacity="0.92"
          stroke="#061411"
          strokeWidth="9"
          strokeLinejoin="round"
        >
          MAYHEM
        </text>

        {/* Foreground sculpted letterforms */}
        <text
          x="300"
          y="45"
          textAnchor="middle"
          fontFamily="Fraunces, Georgia, serif"
          fontWeight="800"
          fontSize="48"
          letterSpacing="5.5"
          fill="url(#mm-title-cream)"
        >
          MAGNET
        </text>
        <text
          x="300"
          y="96"
          textAnchor="middle"
          fontFamily="Fraunces, Georgia, serif"
          fontWeight="800"
          fontSize="55"
          letterSpacing="3.5"
          fill="url(#mm-title-jade)"
        >
          MAYHEM
        </text>

        {/* Bronze-tinted directional polarity flourishes */}
        <line x1="76" y1="30" x2="152" y2="30" stroke="url(#mm-rule-left)" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="155" cy="30" r="2.6" fill="#2EE6A6" />
        <line x1="448" y1="30" x2="524" y2="30" stroke="url(#mm-rule-right)" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="445" cy="30" r="2.6" fill="#FF7B47" />
      </svg>

      <div className="flex items-center gap-3 -mt-1">
        <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#c9a865]" aria-hidden="true" />
        <span className="font-ui text-xs sm:text-sm font-bold tracking-[0.28em] uppercase text-[#ffd98a] drop-shadow-[0_2px_8px_rgba(3,10,8,0.9)]">
          The Shattered Heart
        </span>
        <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#c9a865]" aria-hidden="true" />
      </div>
    </div>
  );
}
