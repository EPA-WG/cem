// Measure host order, native insertion and binding independently. A dropdown
// host can precede the trigger while its native popover is still absent.
import assert from 'node:assert/strict';

const elapsed = (a, b) => Math.round((b.at - a.at) * 10) / 10;
const insertion = (row, key) => row.events.find(e => e.type === 'dom' && e.key === key);

export function auditOrder(row, prior, priorOutcome) {
    assert.ok(!prior.earlier && (row.earlier ? row.dropdownFirst === !!prior.dropdownFirst
        : row.dropdownFirst && !prior.dropdownFirst));
    assert.equal(row.route, prior.route);
    const order = row.events.filter(e => e.type === 'order');
    const button = order.find(e => e.button);
    const popup = order.find(e => e.popup);
    const binding = order.find(e => e.bound);
    const link = insertion(row, 'link'), theme = insertion(row, 'theme');
    const end = row.events.at(-1);
    assert.ok(order.length && order[0].dropdown && order[0].host && button && popup && binding);
    assert.equal(button.button, theme.node);
    assert.equal(button.bound, theme.sample.bound);
    assert.equal(theme.node, end.theme.id);
    if (end.menu) assert.equal(popup.popup, end.menu.id);
    const buttonIndex = order.indexOf(button), popupIndex = order.indexOf(popup);
    for (const [i, event] of order.entries()) {
        assert.equal(event.first, row.dropdownFirst);
        assert.equal(event.host, order[0].host);
        assert.equal(event.dropdown, order[0].dropdown);
        assert.equal(event.button, i < buttonIndex ? null : button.button);
        assert.equal(event.popup, i < popupIndex ? null : popup.popup);
        if (event.bound) assert.ok(event.popup && event.button);
        if (i) assert.ok(event.at >= order[i - 1].at);
    }
    assert.ok(order.at(-1).bound);
    const second = row.events.filter(e => e.type === 'keydown')[1];
    const reads = row.resources.filter(([path]) => path.endsWith('/cem-dropdown.xhtml'));
    assert.ok(reads.length);
    const firstRead = Math.min(...reads.map(([, start]) => start));
    let defined;
    if (row.earlier) {
        assert.equal(reads.length, 2);
        assert.equal(row.dropdowns.length, 2);
        const [page, nested] = row.dropdowns;
        assert.equal(page.src, '@epa-wg/cem-components/components/cem-dropdown/cem-dropdown.xhtml#cem-dropdown');
        assert.deepEqual(page.diagnostics, []);
        assert.equal(nested.owner, 'cem-theme-switch');
        assert.equal(nested.src, '../cem-dropdown/cem-dropdown.xhtml#cem-dropdown');
        assert.deepEqual(nested.diagnostics, ['cem-element.registry_same_scope_duplicate']);
        defined = row.events.find(e => e.type === 'defined' && e.tag === 'cem-dropdown');
        assert.ok(defined && defined.at <= order[0].at);
    }
    return {
        popupAtInsertion: !!button.popup, boundAtInsertion: button.bound,
        popupToButton: elapsed(popup, button), buttonToBinding: elapsed(button, binding),
        linkToTheme: elapsed(link, theme), secondTabToTheme: elapsed(second, theme),
        definitionToHosts: defined && elapsed(defined, order[0]),
        dropdownReads: reads.length, firstReadToHosts: elapsed({ at: firstRead }, order[0]),
        priorLinkToTheme: elapsed(insertion(prior, 'link'), insertion(prior, 'theme')),
        priorBoundAtInsertion: insertion(prior, 'theme').sample.bound,
        priorThemeFocus: priorOutcome.themeFocus, priorOpened: priorOutcome.opened,
        priorBoundAtClick: priorOutcome.boundAtClick,
    };
}
