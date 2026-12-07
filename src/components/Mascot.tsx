/** だるま先生（オリジナルキャラクター）。mood で表情が変わる。 */
export type Mood = 'normal' | 'happy' | 'cheer' | 'oops' | 'sleepy';

export function Mascot({ mood = 'normal', size = 96, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  const ink = '#23215E';
  const eyes = {
    normal: <><circle cx="80" cy="98" r="9" fill={ink} /><circle cx="120" cy="98" r="9" fill={ink} /><circle cx="83" cy="95" r="3" fill="#fff" /><circle cx="123" cy="95" r="3" fill="#fff" /></>,
    happy: <><path d="M70 100q10-12 20 0M110 100q10-12 20 0" fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" /></>,
    cheer: <><path d="M72 92l14 7-14 7M128 92l-14 7 14 7" fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></>,
    oops: <><circle cx="80" cy="99" r="7" fill={ink} /><circle cx="120" cy="99" r="7" fill={ink} /></>,
    sleepy: <><path d="M70 99h20M110 99h20" stroke={ink} strokeWidth="7" strokeLinecap="round" /></>,
  }[mood];
  const mouth = {
    normal: <path d="M88 118q12 10 24 0" />,
    happy: <path d="M84 114q16 18 32 0z" fill="#FF6B6B" />,
    cheer: <path d="M84 112q16 22 32 0z" fill="#FF6B6B" />,
    oops: <path d="M90 122q10-7 20 0" />,
    sleepy: <circle cx="100" cy="120" r="5" fill="none" />,
  }[mood];
  return (
    <svg className={'mascot ' + className} width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="だるま先生">
      <g stroke={ink} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
        <path d="M100 22c46 0 74 36 74 82 0 46-30 76-74 76s-74-30-74-76c0-46 28-82 74-82z" fill="#FF6B6B" />
        <ellipse cx="100" cy="96" rx="48" ry="40" fill="#fff" />
        <path d="M30 66c22-12 46-17 70-17s48 5 70 17l-4 16c-22-10-44-14-66-14s-44 4-66 14z" fill="#FFD23F" />
        <path d="M160 72l22-14M160 78l24 4" fill="none" />
        <g fill="none">{mouth}</g>
        <path d="M62 160q38 16 76 0" fill="none" strokeWidth="5" opacity=".35" />
      </g>
      {eyes}
      <ellipse cx="66" cy="114" rx="7" ry="4" fill="#FF6B6B" opacity=".55" />
      <ellipse cx="134" cy="114" rx="7" ry="4" fill="#FF6B6B" opacity=".55" />
      {mood === 'oops' && <path d="M150 40q8 14 0 20q-8-6 0-20z" fill="#7CC8FF" stroke={ink} strokeWidth="4" />}
      {mood === 'cheer' && <g fill="#FFD23F" stroke={ink} strokeWidth="4" strokeLinejoin="round"><path d="M18 30l5 10 11 2-8 7 2 11-10-5-10 5 2-11-8-7 11-2z" /><path d="M176 120l4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1z" /></g>}
    </svg>
  );
}

/** だるま先生の吹き出し */
export function Coach({ mood = 'normal', children, size = 84 }: { mood?: Mood; children: React.ReactNode; size?: number }) {
  return (
    <div className="coach">
      <Mascot mood={mood} size={size} />
      <div className="bubble">{children}</div>
    </div>
  );
}
