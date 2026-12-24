// Keep simultaneous mouse and emulated touch commands in different Firefox
// processes. Only the explicit routing diagnostic should share a Firefox launch.
export async function runSliderBrowsers({ chromium, firefox }, run, releaseCheck) {
    async function launch(engine, type, inputs) {
        const browser = await type.launch();
        try {
            await Promise.all(inputs.map(touch => run(engine, browser, touch)));
        } finally {
            await browser.close();
        }
    }

    if (releaseCheck) return launch('firefox', firefox, [false]);
    await Promise.all([
        launch('chromium', chromium, [false, true]),
        launch('firefox', firefox, [false]),
        launch('firefox', firefox, [true]),
    ]);
}
