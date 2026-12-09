/**
 * A drawn token under a magnifier, in the site's blueprint lines: a coin, a lens, and dimension marks.
 * `mark` is the glyph on the coin: '?' when nothing was found, '!' when something failed.
 */
export function BlueprintArt({ mark = '?' }: { mark?: '?' | '!' }) {
  return (
    <svg className="sl-art" viewBox="0 0 240 150" width="240" height="150" aria-hidden>
      <g className="sl-art-guide">
        <circle cx="92" cy="74" r="58" pathLength={1} />
        <path d="M20 140h200M34 132v16M150 132v16" pathLength={1} />
        <path d="M92 8v10M92 130v10M26 74h10M148 74h10" pathLength={1} />
      </g>
      <g className="sl-art-coin">
        <circle cx="92" cy="74" r="42" pathLength={1} />
        <circle cx="92" cy="74" r="33" pathLength={1} />
      </g>
      <text className="sl-art-mark" x="92" y="88" textAnchor="middle">{mark}</text>
      <g className="sl-art-lens">
        <circle cx="152" cy="62" r="30" pathLength={1} />
        <path d="M174 84l34 34" pathLength={1} />
      </g>
    </svg>
  );
}
