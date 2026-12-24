export const cases = [
    ...['individual', 'bundle'].flatMap(source => ['single', 'siblings'].map(layout => ({ layout, source }))),
    ...['cem-gallery-page', 'cem-gallery-nav'].map(layout => ({ layout, source: 'individual' })),
    ...['cem-icon', 'cem-icon-button'].flatMap(target =>
        ['explicit-first', 'automatic-first', 'automatic-fast', 'explicit-fast'].map(order =>
            ({ layout: 'paired', source: 'individual', target, order }))),
    ...['explicit-first', 'automatic-first'].map(order =>
        ({ layout: 'shared', source: 'individual', target: 'cem-icon-button', order })),
];

export const key = (engine, mode, test) =>
    [engine, mode, test.layout, test.source, test.target, test.order].filter(Boolean).join('-');
