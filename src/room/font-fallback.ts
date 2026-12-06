const FALLBACK = 'Newsreader Fallback'

function fallback(local: string, style: 'normal' | 'italic', weight: string, sizeAdjust: number) {
  const metric = (em: number) => `${((em / sizeAdjust) * 100).toFixed(1)}%`
  return `@font-face {
  font-family: '${FALLBACK}';
  font-style: ${style};
  font-weight: ${weight};
  src: local('${local}');
  size-adjust: ${(sizeAdjust * 100).toFixed(1)}%;
  ascent-override: ${metric(0.74)};
  descent-override: ${metric(0.26)};
  line-gap-override: 0%;
}`
}

export const FONT_FALLBACK_CSS = [
  fallback('Georgia', 'normal', '200 449', 0.954),
  fallback('Georgia', 'normal', '450 549', 0.976),
  fallback('Georgia Bold', 'normal', '550 800', 0.86),
  fallback('Georgia Italic', 'italic', '200 549', 0.876),
].join('\n\n')
