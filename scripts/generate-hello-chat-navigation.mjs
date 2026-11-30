// Generate Better Git's TypeScript and guide facts from the Hello Chat wire contract.
// Run npm run protocol:generate after changing the JSON. — GPT-6.2 Sol
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const source = 'docs/hello-chat-navigation-v1.json';
const file = path => new URL(`../${path}`, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const protocol = JSON.parse(read(source));
const { version, actions, probeStatuses, outcomes, admissionMs, maxFrameBytes, endpoint } = protocol;
const quote = value => JSON.stringify(value);
const actionIds = Object.keys(actions);
const owners = {
    'better-git-vscode.next-scm-change': { step: 'goToNextDiffOnce', direction: 'next' },
    'better-git-vscode.previous-scm-change': { step: 'goToPreviousDiffOnce', direction: 'previous' },
    'better-git-vscode.next-changed-file': { step: 'goToFirstOrNextFile', direction: 'next' },
    'better-git-vscode.previous-changed-file': { step: 'goToLastOrPreviousFile', direction: 'previous' },
};
const registered = new Set(JSON.parse(read('package.json')).contributes.commands.map(({ command }) => command));
assert.deepEqual(Object.values(actions).sort(), Object.keys(owners).sort(), 'Every voice action maps to one supported command.');
assert.ok(Object.values(actions).every(command => registered.has(command)), 'Each owner is a public VS Code command.');
assert.ok([version, admissionMs, maxFrameBytes].every(value => Number.isSafeInteger(value) && value > 0));

function template(value, fields) {
    assert.match(value, /^[a-z0-9/.{}-]+$/i);
    const tokens = Array.from(value.matchAll(/\{(\w+)\}/g), match => match[1]);
    assert.deepEqual(tokens.sort(), Object.keys(fields).sort(), 'The endpoint uses its expected identities.');
    return '`' + value.replace(/\{(\w+)\}/g, (_, key) => '${' + fields[key] + '}') + '`';
}

const guideFacts = `## Version ${version}

| Action | Better Git owner |
| --- | --- |
${Object.entries(actions).map(([action, command]) => `| \`${action}\` | \`${command}\` |`).join('\n')}

Discover endpoints at \`${endpoint.directoryTemplate}/${endpoint.socketNameTemplate}\`.
The admission window is ${admissionMs} ms from the phrase's original timestamp.
A request frame can use up to ${maxFrameBytes} bytes including its newline.

| Action outcome | Meaning |
| --- | --- |
${Object.entries(outcomes).map(([status, meaning]) => `| \`${status}\` | ${meaning} |`).join('\n')}`;

const example = fields => `\`\`\`json
${quote({ version, ...fields })}
\`\`\``;
const exampleId = 'b21532d0-6d21-48a6-9f0b-bf0bd2193a52';
const render = {
    'src/voiceNavigationBridge.ts': {
        facts: `const actions = [${actionIds.map(quote).join(', ')}] as const;
export type VoiceNavigationAction = typeof actions[number];
type VoiceNavigationProbeStatus = ${probeStatuses.map(quote).join(' | ')};
export type VoiceNavigationOutcome = ${Object.keys(outcomes).map(quote).join(' | ')};
const protocolVersion = ${version};
const requestLifetimeMs = ${admissionMs};
const maxFrameBytes = ${maxFrameBytes};`,
        socket: `    const destination = path.join(directory, ${template(endpoint.socketNameTemplate, {
            codePid: 'editorPID', extensionHostPid: 'process.pid', uuid: 'randomUUID()'
        })});`,
    },
    'src/extension.ts': {
        directory: `            ${template(endpoint.directoryTemplate, { uid: 'uid' })},`,
        navigation: `const voiceNavigationSteps: Record<VoiceNavigationAction, (check: NavigationCheckpoint) => Promise<void>> = {
${Object.entries(actions).map(([action, command]) => `    ${quote(action)}: ${owners[command].step},`).join('\n')}
};`,
        direction: `                lastNavDirection = ${actionIds.filter(action => owners[actions[action]].direction === 'next')
            .map(action => `action === ${quote(action)}`).join(' || ')} ? "next" : "previous";`,
    },
    'docs/hello-chat-navigation.md': {
        facts: guideFacts,
        probe: example({ type: 'probe', id: exampleId, issuedAtMs: 1796000000000, action: actionIds[0] }),
        execute: example({ type: 'execute', id: exampleId }),
    },
};

const checking = process.argv.includes('--check');
for (const [name, blocks] of Object.entries(render)) {
    const original = read(name);
    let result = original;
    for (const [label, generated] of Object.entries(blocks)) {
        const region = new RegExp(`^([^\\S\\n]*)(?://|<!--) BEGIN HELLO CHAT ${label}(?: -->)?\\n[\\s\\S]*?^\\1(?://|<!--) END HELLO CHAT ${label}(?: -->)?$`, 'gm');
        const matches = [...result.matchAll(region)];
        assert.equal(matches.length, 1, `${name} needs one Hello Chat ${label} block`);
        const block = matches[0][0].split('\n');
        result = result.replace(region, () => [block[0], generated, block.at(-1)].join('\n'));
    }
    if (result === original) { continue; }
    if (checking) {
        console.error(`${name} is out of date. Run npm run protocol:generate.`);
        process.exitCode = 1;
    } else {
        writeFileSync(file(name), result);
    }
}
