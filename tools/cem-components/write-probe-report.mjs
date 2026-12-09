import { writeFile, rename } from 'node:fs/promises';

// Each runner owns its output directory and awaits report writes serially.
// Keep the previous complete report if the process stops during serialization.
export async function writeProbeReport(file, contents) {
    const pending = `${file}.tmp`;
    await writeFile(pending, contents);
    await rename(pending, file);
}
