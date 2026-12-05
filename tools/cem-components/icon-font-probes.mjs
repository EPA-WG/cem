// Browser-side assertions: FontFaceSet.check() alone accepts nonexistent families.
export async function loadIconFonts() {
    const required = [
        ['Material Icons', '24px "Material Icons"', 'shopping_cart'],
        ['Font Awesome 5 Free', '900 24px "Font Awesome 5 Free"', '\uf382'],
    ];
    const result = [];
    for (const [family, spec, text] of required) {
        const faces = await document.fonts.load(spec, text);
        if (!faces.length || faces.some(face => face.status !== 'loaded')) throw new Error(`Required font did not load: ${family}`);
        result.push({ family, faces: faces.map(face => ({ family: face.family, weight: face.weight, style: face.style, status: face.status })) });
    }
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(done));
    return { providers: result, resourceUrls: performance.getEntriesByType('resource').map(entry => entry.name)
        .filter(url => /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|use\.fontawesome\.com)\//.test(url)) };
}

export function measureIconFonts() {
    const root = document.querySelector('cem-gallery-page > [part=content]');
    const visible = node => node.checkVisibility({ checkVisibilityCSS: true });
    const material = [...root.querySelectorAll('.material-icons[part~=glyph]')].filter(visible).map(node => {
        const style = getComputedStyle(node), range = document.createRange();
        range.selectNodeContents(node);
        const rect = range.getBoundingClientRect(), size = parseFloat(style.fontSize);
        return { name: node.textContent.trim(), family: style.fontFamily, size, width: rect.width, emWidth: rect.width / size,
            letterSpacing: style.letterSpacing, features: style.fontFeatureSettings };
    });
    const awesome = [...root.querySelectorAll('i.fas[part~=glyph]')].filter(visible).map(node => {
        const style = getComputedStyle(node, '::before');
        return { family: style.fontFamily, weight: style.fontWeight, content: style.content, size: parseFloat(style.fontSize), letterSpacing: parseFloat(style.letterSpacing) || 0, width: node.getBoundingClientRect().width };
    });
    return { materialCount: material.length, materialNames: [...new Set(material.map(row => row.name))],
        materialUnshaped: material.filter(row => !row.family.includes('Material Icons') || row.emWidth < .8 || row.emWidth > 1.25),
        awesomeCount: awesome.length, awesome,
        loadedFaces: [...document.fonts].filter(face => face.status === 'loaded').map(face => ({ family: face.family, weight: face.weight, status: face.status })) };
}
