import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { createCemStoryRuntime, cemComponentDeclarationSource } from '../../.storybook/preview.js';

const meta: Meta = { title: 'CEM Elements/Choice Payload Contract', tags: ['test'] };
export default meta;
type Choice = HTMLElement & { value: string; expanded: boolean };

function scenario(component: 'cem-select' | 'cem-autocomplete' | 'cem-timepicker', fallback: boolean): StoryObj {
    return { render: () => '<section></section>', play: async ({ canvasElement }) => {
        const { runtime, scope, declare } = createCemStoryRuntime(canvasElement, fallback);
        const tag = `renamed-choice-${crypto.randomUUID()}`;
        const source = (await cemComponentDeclarationSource(component))
            .replaceAll('cem-option-group', 'choice-section').replaceAll('cem-option', 'choice-entry');
        const declaration = await declare(source, tag);
        const form = document.createElement('form');
        const host = document.createElement(tag) as Choice;
        const time = component === 'cem-timepicker';
        host.setAttribute('payload-item', 'forged'); // Instance data cannot replace declaration metadata.
        host.setAttribute('name', 'choice');
        host.innerHTML = time
            ? '<input slot="input" type="text" name="choice" value="09:00" aria-label="Time"><button slot="toggle" type="button">Choose time</button><choice-entry value="09:00">Morning</choice-entry><choice-entry value="10:00" disabled>Unavailable</choice-entry>'
            : '<choice-section label="Choices"><choice-entry value="a" selected>Alpha</choice-entry><choice-entry value="b" disabled>Unavailable</choice-entry></choice-section>';
        form.append(host); canvasElement.append(form);
        try {
            await runtime.whenRenderSettled(host);
            expect(new FormData(form).getAll('choice')).toEqual([time ? '09:00' : 'a']);
            if (component === 'cem-select') {
                const control = host.querySelector<HTMLButtonElement>('[part~=control]');
                if (!control) throw new Error('Missing select control');
                control.click();
            } else host.expanded = true;
            await runtime.whenRenderSettled(host);
            const options = [...host.querySelectorAll('[part~=option]')];
            expect(options).toHaveLength(2);
            expect(options[0].textContent?.trim()).toBe(time ? 'Morning' : 'Alpha');
            expect(options[1].getAttribute('aria-disabled')).toBe('true');
            host.remove(); form.append(host);
            await runtime.whenRenderSettled(host);
            expect(new FormData(form).getAll('choice')).toEqual([time ? '09:00' : 'a']);
            expect(runtime.diagnosticsFor(host)).toEqual([]);
        } finally { form.remove(); declaration.remove(); scope.dispose(); }
    } };
}

export const SelectWorker = scenario('cem-select', false);
export const SelectFallback = scenario('cem-select', true);
export const EditableWorker = scenario('cem-autocomplete', false);
export const EditableFallback = scenario('cem-autocomplete', true);
export const TimeWorker = scenario('cem-timepicker', false);
export const TimeFallback = scenario('cem-timepicker', true);
