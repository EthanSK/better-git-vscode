// Build the macOS scroll, display and keyboard workers into the extension's existing dist artifact directory.
// Users run the bundled binaries; they never need Swift/Xcode installed. Other platforms do not use it.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
if (process.platform === 'darwin') {
    const dist = fileURLToPath(new URL('../dist/', import.meta.url));
    build("scmReviewScroll", "scm-review-scroll");
    build("displayMonitor", "display-monitor");
    build("reviewKeyMonitor", "review-key-monitor");

    function build(name, executable) {
        const source = fileURLToPath(new URL(`../src/native/${name}.swift`, import.meta.url));
        mkdirSync(dist, { recursive: true });
        const slices = ['arm64', 'x86_64'].map(arch => `${dist}/${executable}-${arch}`);
        try {
            for (const [index, arch] of ['arm64', 'x86_64'].entries()) {
                execFileSync('/usr/bin/xcrun', ['swiftc', '-O', '-target', `${arch}-apple-macosx11.0`, source, '-o', slices[index]], { stdio: 'inherit' });
            }
            execFileSync('/usr/bin/lipo', ['-create', ...slices, '-output', `${dist}/${executable}`]);
            execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', `${dist}/${executable}`]);
        } finally { for (const slice of slices) { rmSync(slice, { force: true }); } }
    }
}
