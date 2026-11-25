/** زخرفة الهوية على الخلفيات الداكنة: نجوم رباعية مقعّرة وعلامات × (خطوط فقط، بشفافية خفيفة) */
const SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="#C4A8E8" stroke-opacity="0.16" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">` +
  `<path d="M48 22Q50 46 74 48Q50 50 48 74Q46 50 22 48Q46 46 48 22Z"/>` +
  `<path d="M0 0L7 7M96 0L89 7M0 96L7 89M96 96L89 89"/></svg>`;

export const BRAND_PATTERN_STYLE = {
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(SVG)}")`,
  backgroundSize: '96px 96px',
} as const;
