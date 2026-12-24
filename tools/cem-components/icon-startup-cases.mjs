// Reuse the five profiles with request-start skips. Controls exercise
// authority independently of the timed, deliberately stalled icon read.
export function startupCases(suite) {
    const profiles = suite.filter(test => test.policy === 'slow');
    const controls = suite.filter(test => profiles.some(t => t.profile === test.profile)
        && ['normal', 'denied', 'refused'].includes(test.policy));
    const cases = [...controls];
    for (let trial = 1; trial <= 2; trial++) {
        for (const delayMs of [null, 500, 1000, 1600]) {
            for (const test of profiles) cases.push({ ...test, delayMs, trial });
        }
    }
    return cases;
}
