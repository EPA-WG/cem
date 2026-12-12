import assert from 'node:assert/strict';

// Diagnostic response transform; adoption requires the owner's layout decision.
export function wideToolbarCandidate(source) {
    const height=source.match(/min-block-size: (max\(var\(--cem-coupling-zone-min\)[^;]+);/)?.[1];
    assert.ok(height, 'existing canonical row metrics required');
    const breakpoint='      @media (max-width: 40rem) {';
    assert.ok(source.includes(breakpoint), 'existing narrow layout required');
    return source.replace(breakpoint, `      @media (width > 40rem) {
        [part~='navigation-row'] {
          display: grid;
          grid-template-columns: minmax(0, 1fr) max-content max-content;
          grid-template-areas: 'title title title' 'index label theme';
          grid-template-rows: auto minmax(${height}, auto);
        }
        [part~='title'] { grid-area: title; }
        [part~='index'] { grid-area: index; justify-self: start; }
        [part~='theme-label'] { grid-area: label; margin-inline-start: 0; }
        [part~='theme'] { grid-area: theme; justify-self: end; }
      }
${breakpoint}`);
}

export const originalWideToolbarLayout=`@media (width > 40rem) {
  cem-gallery-page > header[part=navigation] > nav { display: flex; }
  cem-gallery-page > header[part=navigation] [part=theme-label] { margin-inline-start: auto; }
}`;

// Runs in the browser; report actual geometry, never round it into token values.
export function measureHeaderSizing() {
    const nav=document.querySelector('header[part=navigation] > nav');
    const title=nav.querySelector('h1');
    const rootFont=parseFloat(getComputedStyle(document.documentElement).fontSize);
    const range=document.createRange(); range.selectNodeContents(title);
    const box=node=>{const r=node.getBoundingClientRect();return {width:r.width,height:r.height,x:r.x,y:r.y,widthRem:r.width/rootFont,heightRem:r.height/rootFont};};
    const style=getComputedStyle(nav);
    return { rootFont, row:box(nav), title:box(title), titleFont:getComputedStyle(title).font,
        titleLines:[...new Set([...range.getClientRects()].map(rect=>rect.top))].length,
        gap:style.columnGap, tokens:Object.fromEntries(['--cem-dim-large','--cem-gap-related','--cem-control-height','--cem-control-padding-x','--cem-control-padding-y','--cem-coupling-zone-min','--cem-icon-size'].map(name=>[name,style.getPropertyValue(name).trim()])),
        controls:[...nav.querySelectorAll(':scope > [part=index], :scope > [part=theme-label], :scope > [part=theme]')].map(node=>({part:node.getAttribute('part'),box:box(node),font:getComputedStyle(node).font})) };
}
