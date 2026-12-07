// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>;
// the platform ships no stylesheet of its own, so the site's look is this
// recipe and the styles its engineer writes. Rules that fetch, execute or
// cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#0F1D33;--surface:#182A47;--raised:#22355A;--section:#122440;--text:#F4F8FC;--dim:#B9C6DA;--accent:#FFB347;--accent-ink:color-mix(in srgb, var(--text) 55%, var(--background));--ink-on-accent:#16233B;--ended:#FF8A5C;--secondary:#8FD8D2;--ctl-edge:#7A8FB4;--radius:14px;--radius-inner:10px}html{background:var(--background);color:var(--text);font-family:'Figtree',system-ui,sans-serif;font-size:17px;line-height:1.65}h1,h2,h3{font-family:'Outfit',system-ui,sans-serif;font-weight:600;letter-spacing:-0.01em;text-wrap:balance}p,li,figcaption{text-wrap:pretty}:focus-visible{outline:3px solid var(--secondary);outline-offset:2px}@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}";
