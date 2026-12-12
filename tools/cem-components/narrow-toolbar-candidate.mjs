import assert from 'node:assert/strict';

// Review-only transform of the HTTP response. Do not apply to shipped demos
// until the owner chooses the narrow-toolbar layout.
export function narrowToolbarCandidate(source) {
    const height = source.match(/min-block-size: (max\(var\(--cem-coupling-zone-min\)[^;]+);/)?.[1];
    assert.ok(height, 'existing demo row reservation must be present');
    const current = "[part~='navigation-row'] { flex-wrap: wrap; }";
    assert.ok(source.includes(current), 'existing narrow breakpoint must be present');
    return source.replace(current, `[part~='navigation-row'] {
          display: grid;
          grid-template-columns: minmax(0, 1fr) max-content;
          grid-template-areas: 'title title' 'index index' 'label theme';
          grid-template-rows: auto repeat(2, minmax(${height}, auto));
        }
        [part~='title'] { grid-area: title; }
        [part~='index'] { grid-area: index; justify-self: start; }
        [part~='theme-label'] { grid-area: label; margin-inline-start: 0; justify-self: end; }
        [part~='theme'] { grid-area: theme; justify-self: end; }`);
}

// Restore the original flex layout temporarily to compare native dimensions
// on the same initialized nodes; no pointer, focus or selection manipulation.
export const originalToolbarLayout = `@media (max-width: 40rem) {
  cem-gallery-page > header[part=navigation] > nav { display: flex; flex-wrap: wrap; }
  cem-gallery-page > header[part=navigation] [part=theme-label] { margin-inline-start: auto; }
}`;
