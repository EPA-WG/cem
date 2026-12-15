#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '../../packages/cem-components');
const repoRoot = join(packageRoot, '..', '..');
const declaration = await readFile(join(packageRoot, 'src/components/cem-autocomplete/cem-autocomplete.xhtml'), 'utf8');
const css = declaration.match(/\{style(?:\s+[^|{}]*)?\s*\|```([\s\S]*?)```\s*\}/i)?.[1];
if (!css) throw new Error('Autocomplete declaration must contain embedded CSS');
const componentCss = `@scope (cem-autocomplete) {${css}}`;
const themeCss = await readFile(
    join(repoRoot, 'packages', 'cem-theme', 'dist', 'lib', 'css', 'cem-combined.css'),
    'utf8',
);
const browser = await chromium.launch({ headless: true });

try {
    const context = await browser.newContext({ forcedColors: 'active', javaScriptEnabled: true });
    const page = await context.newPage();
    await page.setContent(`
        <style>${themeCss}\n${componentCss}</style>
        <main class="cem-theme-light">
            <button id="focus-start" type="button">Focus start</button>
            <cem-autocomplete id="autocomplete-host">
                <div class="cem-autocomplete" part="root">
                    <label class="cem-autocomplete__label" part="label" for="autocomplete-input">Person</label>
                    <input
                        id="autocomplete-input"
                        class="cem-autocomplete__control" part="control"
                        role="combobox"
                        aria-autocomplete="list"
                        aria-expanded="true"
                        aria-controls="autocomplete-popup"
                        aria-activedescendant="selected-active-option"
                        value="Ada Lovelace"
                    >
                    <div id="autocomplete-popup" class="cem-autocomplete__popup" part="popup" role="listbox">
                        <div
                            id="selected-active-option"
                            class="cem-autocomplete__option" part="option"
                            role="option"
                            aria-selected="true"
                            aria-disabled="false"
                            data-active="true"
                        >Ada Lovelace</div>
                        <div
                            id="hover-option"
                            class="cem-autocomplete__option" part="option"
                            role="option"
                            aria-selected="false"
                            aria-disabled="false"
                        ><strong style="color:red;background:yellow linear-gradient(red,yellow)">Grace</strong> Hopper</div>
                        <div
                            id="disabled-option"
                            class="cem-autocomplete__option" part="option"
                            role="option"
                            aria-selected="false"
                            aria-disabled="true"
                        >Unavailable</div>
                    </div>
                </div>
            </cem-autocomplete>
            <cem-autocomplete id="later-host">
                <div class="cem-autocomplete" part="root">
                    <label id="later-label" class="cem-autocomplete__label" part="label" for="later-input">Later field</label>
                    <input id="later-input" class="cem-autocomplete__control" part="control" value="Later content">
                </div>
            </cem-autocomplete>
        </main>
    `);
    await page.evaluate(() => {
        window.__autocompletePointerEvents = { input: [], option: [] };
        window.__autocompleteMutationEvents = [];
        for (const [key, id] of [
            ['input', 'autocomplete-input'],
            ['option', 'hover-option'],
        ]) {
            const element = document.getElementById(id);
            for (const eventName of ['pointerenter', 'pointerleave']) {
                element.addEventListener(eventName, (event) => {
                    window.__autocompletePointerEvents[key].push(`${eventName}:${event.isTrusted}`);
                });
            }
        }
        for (const eventName of ['click', 'input', 'change']) {
            document.addEventListener(eventName, () => window.__autocompleteMutationEvents.push(eventName));
        }
    });

    const baseline = await page.evaluate(captureAutocompleteForcedColorState);
    assert(baseline.forcedColors, 'forced-colors media query did not activate');
    assert(baseline.input.boxShadow === 'none', 'autocomplete input retained its indicator shadow');
    assert(baseline.popup.backgroundColor === baseline.system.canvas, 'autocomplete popup did not map to Canvas');
    assert(baseline.popup.borderColor === baseline.system.canvasText, 'autocomplete popup border did not map to CanvasText');
    assert(baseline.popup.color === baseline.system.canvasText, 'autocomplete popup text did not map to CanvasText');
    assert(baseline.popup.zIndex === '1', 'autocomplete popup lost its bounded physical stacking value');
    const assertActivePaint = (row, tokens) => {
        assert(row.forcedColorAdjust === 'none', 'enabled highlight lost its adjustment boundary');
        assert(row.backgroundColor === tokens.activeBackground, 'highlight lost its forced-active background');
        assert(row.color === tokens.activeText, 'highlight lost its forced-active text');
    };
    assertActivePaint(baseline.selectedActive, baseline.tokens);
    assert(baseline.hover.forcedColorAdjust === 'auto', 'idle option lost automatic color adjustment');
    assert(baseline.selectedActive.outlineStyle === 'solid', 'selected option lost its inset outline');
    assert(
        baseline.selectedActive.outlineWidth === baseline.tokens.selected,
        'selected option outline has the wrong width',
    );
    assert(
        baseline.selectedActive.outlineColor === baseline.system.selectedItem,
        'selected option outline did not map to SelectedItem',
    );
    assert(baseline.disabled.color === baseline.system.grayText, 'disabled option did not map to GrayText');

    await page.locator('#hover-option').hover();
    await page.evaluate(nextFrame);
    const hovered = await page.evaluate(captureAutocompleteForcedColorState);
    assertActivePaint(hovered.hover, hovered.tokens);
    assert(hovered.rich.color === hovered.hover.color, 'formatted text did not inherit hover color');
    assert(hovered.rich.backgroundColor === 'rgba(0, 0, 0, 0)', 'formatted text kept a decorative fill');
    assert(hovered.rich.backgroundImage === 'none', 'formatted text kept a decorative gradient');
    assert(!hovered.laterLabelHover, 'later structural content intercepted popup hover');
    assert(equalRect(hovered.hover.rect, baseline.hover.rect), 'option hover changed option geometry');
    assert(equalRect(hovered.hostRect, baseline.hostRect), 'option hover changed host geometry');
    assert(hovered.hostHtml === baseline.hostHtml, 'option hover changed autocomplete DOM or ARIA');
    assert(hovered.semanticState === baseline.semanticState, 'option hover changed selected or active state');
    assertActivePaint(hovered.selectedActive, hovered.tokens);
    assert(
        hovered.selectedActive.outlineColor === hovered.system.selectedItem,
        'hover on another option removed selected coexistence',
    );

    await page.mouse.move(0, 0);
    await page.evaluate(nextFrame);
    const disabledBaseline = await page.evaluate(captureAutocompleteForcedColorState);
    await page.locator('#disabled-option').hover();
    await page.evaluate(nextFrame);
    const disabledHover = await page.evaluate(captureAutocompleteForcedColorState);
    assert(
        disabledHover.disabled.backgroundColor === disabledBaseline.disabled.backgroundColor,
        'disabled option acquired hover fill',
    );
    assert(disabledHover.disabled.forcedColorAdjust === 'auto', 'disabled hover lost automatic color adjustment');
    assert(disabledHover.disabled.color === disabledBaseline.disabled.color, 'disabled option acquired hover text');
    assert(equalRect(disabledHover.disabled.rect, disabledBaseline.disabled.rect), 'disabled hover changed geometry');
    assert(disabledHover.semanticState === baseline.semanticState, 'disabled hover changed component state');

    await page.mouse.move(0, 0);
    await page.locator('#focus-start').focus();
    await page.keyboard.press('Tab');
    assert(
        await page.locator('#autocomplete-input').evaluate((element) => document.activeElement === element),
        'autocomplete input did not receive keyboard focus',
    );
    const focused = await page.evaluate(captureAutocompleteForcedColorState);
    assert(focused.input.focusVisible, 'autocomplete input did not match :focus-visible');
    assert(focused.input.boxShadow === 'none', 'focused autocomplete input restored an indicator shadow');
    assert(focused.input.outlineStyle === 'solid', 'autocomplete focus fallback is not a solid outline');
    assert(focused.input.outlineWidth === focused.tokens.focus, 'autocomplete focus outline has the wrong width');
    assert(focused.input.outlineColor === focused.system.canvasText, 'autocomplete focus did not map to CanvasText');
    assert(focused.input.ariaExpanded === 'true', 'focus changed the accepted expanded state');

    const focusedBaseline = focused;
    await page.locator('#autocomplete-input').hover();
    await page.evaluate(nextFrame);
    const inputHover = await page.evaluate(captureAutocompleteForcedColorState);
    assert(inputHover.input.focusVisible, 'input hover removed :focus-visible');
    assert(inputHover.input.borderColor === inputHover.system.highlight, 'input hover did not map to Highlight');
    assert(inputHover.input.boxShadow === 'none', 'input hover restored an indicator shadow');
    assert(equalRect(inputHover.input.rect, focusedBaseline.input.rect), 'input hover changed geometry');
    assert(equalOutline(inputHover.input, focusedBaseline.input), 'input hover changed the focus-visible outline');
    assert(inputHover.semanticState === baseline.semanticState, 'input focus/hover changed component state');

    await page.mouse.move(0, 0);
    await page.evaluate(nextFrame);
    const finalState = await page.evaluate(captureAutocompleteForcedColorState);
    assert(
        finalState.pointerEvents.option.join('|') === 'pointerenter:true|pointerleave:true',
        'option did not receive one trusted pointer enter/leave pair',
    );
    assert(
        finalState.pointerEvents.input.join('|') === 'pointerenter:true|pointerleave:true',
        'input did not receive one trusted pointer enter/leave pair',
    );
    assert(finalState.mutationEvents.length === 0, 'hover or focus dispatched a mutation event');
    assert(finalState.hostHtml === baseline.hostHtml, 'hover or focus changed autocomplete DOM or ARIA');
    assert(finalState.semanticState === baseline.semanticState, 'hover or focus changed selected or active state');

    await page.locator('main').evaluate(theme => {
        theme.style.setProperty('--cem-select-option-forced-active-background', 'rgb(11, 25, 37)');
        theme.style.setProperty('--cem-select-option-forced-active-text', 'rgb(252, 240, 218)');
    });
    await page.locator('#hover-option').hover();
    await page.evaluate(nextFrame);
    const inherited = await page.evaluate(captureAutocompleteForcedColorState);
    assert(inherited.tokens.activeBackground === 'rgb(11, 25, 37)', 'background override did not reach the host');
    assert(inherited.tokens.activeText === 'rgb(252, 240, 218)', 'text override did not reach the host');
    assertActivePaint(inherited.selectedActive, inherited.tokens);
    assertActivePaint(inherited.hover, inherited.tokens);
    assert(inherited.rich.color === inherited.tokens.activeText, 'formatted label lost the inherited foreground');

    // Simulate stale activity during a disabled transition, after the trusted-input checks.
    await page.locator('#disabled-option').evaluate(option => { option.dataset.active = 'true'; });
    const stale = await page.evaluate(captureAutocompleteForcedColorState);
    assert(stale.disabled.forcedColorAdjust === 'auto', 'disabled activity suppressed automatic adjustment');
    assert(stale.disabled.color === baseline.system.grayText, 'disabled activity lost GrayText');
    assert(stale.disabled.backgroundColor === baseline.disabled.backgroundColor, 'disabled activity acquired fill');

    await context.close();
    console.log('cem-components autocomplete forced-colors contract verified.');
} finally {
    await browser.close();
}

function captureAutocompleteForcedColorState() {
    const required = (selector) => {
        const element = document.querySelector(selector);
        if (!(element instanceof HTMLElement)) throw new Error(`Expected ${selector}`);
        return element;
    };
    const readSystemColor = (color) => {
        const probe = document.createElement('span');
        probe.style.color = color;
        probe.style.forcedColorAdjust = 'none';
        document.body.append(probe);
        const resolved = getComputedStyle(probe).color;
        probe.remove();
        return resolved;
    };
    const readRect = (element) => {
        const bounds = element.getBoundingClientRect();
        return [bounds.x, bounds.y, bounds.width, bounds.height];
    };
    const readOption = (element) => {
        const styles = getComputedStyle(element);
        return {
            backgroundColor: styles.backgroundColor,
            backgroundImage: styles.backgroundImage,
            color: styles.color,
            forcedColorAdjust: styles.forcedColorAdjust,
            hover: element.matches(':hover'),
            outlineColor: styles.outlineColor,
            outlineStyle: styles.outlineStyle,
            outlineWidth: styles.outlineWidth,
            rect: readRect(element),
        };
    };
    const host = required('#autocomplete-host');
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;forced-color-adjust:none;' +
        'background-color:var(--cem-select-option-forced-active-background);color:var(--cem-select-option-forced-active-text)';
    host.append(probe);
    const active = readOption(probe);
    probe.remove();
    const input = required('#autocomplete-input');
    const popup = required('#autocomplete-popup');
    const selectedActive = required('#selected-active-option');
    const hover = required('#hover-option');
    const disabled = required('#disabled-option');
    const inputStyles = getComputedStyle(input);
    const popupStyles = getComputedStyle(popup);
    const rootStyles = getComputedStyle(document.documentElement);

    return {
        disabled: readOption(disabled),
        forcedColors: matchMedia('(forced-colors: active)').matches,
        hostHtml: host.innerHTML,
        hostRect: readRect(host),
        input: {
            ariaExpanded: input.getAttribute('aria-expanded'),
            borderColor: inputStyles.borderColor,
            boxShadow: inputStyles.boxShadow,
            focusVisible: input.matches(':focus-visible'),
            hover: input.matches(':hover'),
            outlineColor: inputStyles.outlineColor,
            outlineOffset: inputStyles.outlineOffset,
            outlineStyle: inputStyles.outlineStyle,
            outlineWidth: inputStyles.outlineWidth,
            rect: readRect(input),
        },
        hover: readOption(hover),
        rich: readOption(required('#hover-option strong')),
        laterLabelHover: required('#later-label').matches(':hover'),
        mutationEvents: [...window.__autocompleteMutationEvents],
        pointerEvents: structuredClone(window.__autocompletePointerEvents),
        popup: {
            backgroundColor: popupStyles.backgroundColor,
            borderColor: popupStyles.borderColor,
            color: popupStyles.color,
            zIndex: popupStyles.zIndex,
        },
        selectedActive: readOption(selectedActive),
        semanticState: JSON.stringify({
            activeDescendant: input.getAttribute('aria-activedescendant'),
            disabled: disabled.getAttribute('aria-disabled'),
            disabledSelected: disabled.getAttribute('aria-selected'),
            expanded: input.getAttribute('aria-expanded'),
            hoverSelected: hover.getAttribute('aria-selected'),
            selected: selectedActive.getAttribute('aria-selected'),
            selectedActive: selectedActive.getAttribute('data-active'),
        }),
        system: {
            canvas: readSystemColor('Canvas'),
            canvasText: readSystemColor('CanvasText'),
            grayText: readSystemColor('GrayText'),
            highlight: readSystemColor('Highlight'),
            selectedItem: readSystemColor('SelectedItem'),
        },
        tokens: {
            activeBackground: active.backgroundColor,
            activeText: active.color,
            focus: rootStyles.getPropertyValue('--cem-stroke-focus').trim(),
            selected: rootStyles.getPropertyValue('--cem-stroke-selected').trim(),
        },
    };
}

function equalRect(first, second) {
    return first.every((value, index) => value === second[index]);
}

function equalOutline(first, second) {
    return ['outlineColor', 'outlineOffset', 'outlineStyle', 'outlineWidth'].every(
        (property) => first[property] === second[property],
    );
}

function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function assert(condition, message) {
    if (!condition) throw new Error(message);
}
