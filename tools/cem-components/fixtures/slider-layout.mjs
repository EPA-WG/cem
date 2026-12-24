import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Apply the candidate to the real declaration only in the browser route.
// No substitution of the range capability, slot loop or event handlers.
export async function sliderCandidate(source) {
    const css = await readFile(new URL('./slider-layout.css', import.meta.url), 'utf8');
    // Project attributes before selecting the first and last records.
    // The payload node collection itself is a single array in CEM-QL.
    const variables = `{attribute @name=layout}
{cem:variable @name=pair @select='datadom.payload.nodes.attributes'}
{cem:variable @name=first @select='seq:first(pair)'}
{cem:variable @name=last @select='seq:last(pair)'}
{cem:variable @name=firstLabel @select='str:trim(first.aria-label ?? "")'}
{cem:variable @name=lastLabel @select='str:trim(last.aria-label ?? "")'}
{cem:variable @name=split @select='layout == "split" &amp;&amp; datadom.slices.mode == "range"
    &amp;&amp; firstLabel != "" &amp;&amp; lastLabel != "" &amp;&amp; firstLabel != lastLabel
    &amp;&amp; seq:count(pair.aria-labelledby) == 0'}`;
    const extra = `{cem:if @test=split |
   {span @part="caption first-caption" | {$firstLabel}}
   {span @part="caption second-caption" | {$lastLabel}}
   {span @part="track lower"}
   {span @part="active-track lower"}
   {span @part="ticks lower"}
  }`;
    const insertions = [
        ['{slice @name=mode | invalid}', variables + '\n'],
        ['```}', css],
        ['@data-mode={datadom.slices.mode}', '@data-layout={if split {"split"} else {null}} @data-first={if split {first.slot ?? first.data-cem-slider-thumb} else {null}} '],
        ['\n }\n {div @class=cem-slider__inputs', '\n  ' + extra],
    ];
    for (const [marker, before] of insertions) {
        assert.equal(source.split(marker).length, 2, 'Unexpected slider declaration at ' + marker);
        source = source.replace(marker, () => before + marker);
    }
    return source;
}
