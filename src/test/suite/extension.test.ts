// Isolated VS Code checks for Better Git's command registration, manifest bindings and safe transport wiring.
import * as assert from 'assert';

// You can import and use all API from the 'vscode' module
// as well as import your extension to test it
import * as vscode from 'vscode';
// import * as myExtension from '../../extension';

suite('Extension Test Suite', () => {
	vscode.window.showInformationMessage('Start all tests.');

	test('mouse hold transports stay source-specific and cannot trigger the VoiceInk modifier chord', () => {
		const manifest = vscode.extensions.getExtension('EthanSK.better-git-vscode')!.packageJSON;
		for (const [source, modifiers] of [['corsair', 'ctrl+cmd'], ['razer', 'cmd+shift']]) {
			for (const [phase, key, direction] of [['begin', 'f13', 'next'], ['begin', 'f17', 'previous'], ['finish', 'f18', 'next'], ['finish', 'f19', 'previous']]) {
				const binding = manifest.contributes.keybindings.find((item: any) => item.key === `${modifiers}+${key}`);
				assert.strictEqual(binding?.command, `better-git-vscode.${phase}-mouse-navigation-hold`);
				assert.deepStrictEqual(binding?.args, { source, direction });
			}
			const feedbackModifiers = source === 'corsair' ? 'ctrl+alt+cmd' : modifiers;
			for (const [command, key] of [['stage-hold-ready', 'f20'], ['stage-hold-clear', 'f15']]) {
				const binding = manifest.contributes.keybindings.find((item: any) => item.key === `${feedbackModifiers}+${key}`);
				assert.strictEqual(binding?.command, `better-git-vscode.${command}`);
				assert.deepStrictEqual(binding?.args, command === 'stage-hold-clear' ? { source, terminal: true } : source);
			}
		}
		assert.ok(!manifest.contributes.keybindings.some((item: any) =>
			(item.args === 'razer' || item.args?.source === 'razer') && /^ctrl\+alt\+cmd\+shift\+f(?:15|20)$/.test(item.key)),
			'Razer readiness must not pass through the VoiceInk Control+Shift+Option chord');
		// Default Agentic Mouse eyes entry is separate from the entered VS Code page's legacy hold.
		for (const [source, modifiers] of [['corsair', 'ctrl+cmd+shift'], ['razer', 'ctrl+alt']]) {
			for (const [key, direction] of [['f13', 'next'], ['f17', 'previous']]) {
				const normalized = (binding: string) => binding.toLowerCase().split('+').sort().join('+');
				const matches = manifest.contributes.keybindings.filter((item: { key: string; mac?: string }) =>
					normalized(item.mac ?? item.key) === normalized(`${modifiers}+${key}`));
				assert.deepStrictEqual(matches.map((item: any) => item.args.scmOrder), [undefined, 'path', 'name', 'status', 'tree']);
				for (const binding of matches) {
					assert.strictEqual(binding.command, 'better-git-vscode.begin-mouse-navigation-hold');
					const { scmOrder, ...gesture } = binding.args;
					assert.deepStrictEqual(gesture, { source, direction, initialMode: 'changes' });
					assert.strictEqual(binding.when, scmOrder === undefined ? undefined : scmOrder === 'tree'
						? 'scmViewMode == tree' : 'scmViewMode == list && scmViewSortKey == ' + scmOrder);
				}
			}
		}
	});

	test('mouse debug notifications are explicit and off by default', () => {
		const manifest = vscode.extensions.getExtension('EthanSK.better-git-vscode')!.packageJSON;
		const settings = manifest.contributes?.configuration?.properties;
		const logging = settings?.['better-git-vscode.debugLogging'];
		const notifications = settings?.['better-git-vscode.debugNotifications'];
		assert.strictEqual(logging?.default, false);
		assert.ok(String(logging?.description).includes('mouse hold phases'));
		assert.strictEqual(notifications?.type, 'boolean');
		assert.strictEqual(notifications?.default, false, 'physical-input toasts must remain opt-in');
		assert.ok(String(notifications?.description).includes('each mouse hold phase'));
		assert.ok(!/\bwhether\b/i.test(`${logging?.description} ${notifications?.description}`));
	});

	test('mouse holds default to release-only navigation while preserving the button-down experiment', () => {
		const manifest = vscode.extensions.getExtension('EthanSK.better-git-vscode')!.packageJSON;
		const setting = manifest.contributes?.configuration?.properties?.[
			'better-git-vscode.experimentalMouseHoldNavigateOnButtonDown'
		];
		assert.strictEqual(setting?.type, 'boolean');
		assert.strictEqual(setting?.default, false, 'physical holds must leave the review still until button-up');
		assert.strictEqual(setting?.scope, 'application');
		assert.ok(String(setting?.description).includes('until release'));
		assert.ok(String(setting?.description).includes('button-down'));
	});

	test('ships and registers the complete Better Git VS Code identity and namespace', async () => {
		const extension = vscode.extensions.getExtension('EthanSK.better-git-vscode');
		assert.ok(extension, 'Better Git VS Code extension manifest was not loaded by the extension test host');
		const manifest = extension.packageJSON;

		assert.strictEqual(manifest.name, 'better-git-vscode');
		// Cold command activation must wait for Git before synchronous changed-file observers read exports.
		assert.ok(manifest.extensionDependencies?.includes('vscode.git'), 'Git must activate before Better Git');
		assert.strictEqual(manifest.displayName, 'Better Git VS Code');
		assert.strictEqual(manifest.description, 'Fast, keyboard-driven Git change review in VS Code.');
		assert.ok(!manifest.keywords.includes('agentic'), 'current Better Git VS Code branding must not use the retired agentic label');
		assert.strictEqual(manifest.repository?.url, 'https://github.com/EthanSK/better-git-vscode');

		const commandIds = (manifest.contributes?.commands as Array<{ command: string }>).map(item => item.command);
		assert.ok(commandIds.length > 0, 'Better Git VS Code must contribute commands');
		assert.ok(commandIds.every(id => id.startsWith('better-git-vscode.')), 'every contributed command must use better-git-vscode.*');
		assert.ok(!JSON.stringify(manifest).includes('agentic-git'), 'the extension manifest must not contain the retired agentic-git identifier');

		await extension.activate();
		const registeredCommands = new Set(await vscode.commands.getCommands(true));
		const missingRegistrations = commandIds.filter(id => !registeredCommands.has(id));
		assert.deepStrictEqual(
			missingRegistrations,
			[],
			`every contributed Better Git VS Code command must be registered at runtime; missing: ${missingRegistrations.join(', ')}`
		);

		const settingIds = Object.keys(manifest.contributes?.configuration?.properties ?? {});
		assert.ok(settingIds.length > 0, 'Better Git VS Code must contribute settings');
		assert.ok(settingIds.every(id => id.startsWith('better-git-vscode.')), 'every contributed setting must use better-git-vscode.*');
	});

	test('mouse origin gestures have distinct source-tagged navigation and late-stage transports', () => {
		const manifest = vscode.extensions.getExtension('EthanSK.better-git-vscode')!.packageJSON;
		const bindings: Array<{ command: string; mac?: string; args?: unknown }> = manifest.contributes.keybindings;
		for (const source of ['corsair', 'razer']) {
			const modifiers = `ctrl+alt+cmd+${source === 'razer' ? 'shift+' : ''}`;
			for (const [direction, navigate, stage] of [['next', 'f13', 'f18'], ['previous', 'f17', 'f19']]) {
				const navigation = bindings.find(binding => binding.mac === modifiers + navigate);
				assert.strictEqual(navigation?.command, `better-git-vscode.${direction}-scm-change`);
				assert.strictEqual(navigation?.args, source);
				const late = bindings.find(binding => binding.mac === modifiers + stage);
				assert.strictEqual(late?.command, 'better-git-vscode.stage-before-mouse-navigation');
				assert.deepStrictEqual(late?.args, { source, direction });
			}
		}
	});

	test('stage-and-advance editor-title button stays pinned to the far right', () => {
		const extension = vscode.extensions.getExtension('EthanSK.better-git-vscode');
		assert.ok(extension, 'Better Git VS Code extension manifest was not loaded by the extension test host');

		const editorTitleContributions = extension.packageJSON.contributes?.menus?.['editor/title'] as
			| Array<{ command?: string; group?: string }>
			| undefined;
		const stageAndAdvanceContribution = editorTitleContributions?.find(
			contribution => contribution.command === 'better-git-vscode.stage-current-file-and-advance'
		);
		assert.ok(stageAndAdvanceContribution, 'Stage-and-advance editor/title contribution is missing from package.json');

		/*
		 * REGRESSION PIN: VS Code sorts the right-aligned editor-title navigation group in ascending order,
		 * so navigation@100 places the + at the stable far-right hover spot, RIGHT of the built-in diff
		 * Previous/Next Change arrows at orders 10/11. v1.2.19 changed this to navigation@9, swapped the +
		 * to the other side of those arrows, and caused the user-reported "inverse buttons" regression fixed
		 * in v1.2.21. If a future change intentionally moves this button, the developer must consciously
		 * update this pin test AND get user sign-off on the new position rather than silently breaking the
		 * established hover-position muscle memory again.
		 */
		assert.strictEqual(stageAndAdvanceContribution.group, 'navigation@100');
	});

	test('navigation hands enable the correct physical keys in QWERTY and Dvorak', () => {
		const extension = vscode.extensions.getExtension('EthanSK.better-git-vscode');
		assert.ok(extension, 'Better Git VS Code extension manifest was not loaded by the extension test host');
		const manifest = extension.packageJSON;

		const setting = manifest.contributes?.configuration?.properties?.['better-git-vscode.navigationHands'];
		assert.ok(setting, 'navigationHands setting is missing from package.json');
		assert.strictEqual(setting.type, 'string');
		assert.deepStrictEqual(setting.enum, ['right', 'left', 'both']);
		assert.strictEqual(setting.default, 'both', 'both physical key pairs must be enabled by default');
		assert.strictEqual(setting.enumDescriptions?.length, 3, 'every navigation-hand choice needs a Settings UI description');

		const right = '(config.better-git-vscode.navigationHands == right || config.better-git-vscode.navigationHands == both)';
		const left = 'config.better-git-vscode.navigationHands == left || config.better-git-vscode.navigationHands == both';
		// Stage-and-advance keyboard bindings carry the physical key so the extension can hold a held key to
		// exactly one stage (keyboardStageRepeatGuard.ts). Both layouts of one physical key share the tag;
		// plain navigation bindings stay untagged.
		const keyboard = (physicalKey: 'x' | 'z' | 'comma' | 'period') => ({ source: 'keyboard', physicalKey });
		const expected = [
			['better-git-vscode.next-scm-change', 'alt+.', `!config.better-git-vscode.dvorakMode && ${right}`, undefined],
			['better-git-vscode.next-scm-change', 'alt+v', `config.better-git-vscode.dvorakMode && ${right}`, undefined],
			['better-git-vscode.next-scm-change', 'alt+x', `!config.better-git-vscode.dvorakMode && (${left})`, undefined],
			['better-git-vscode.next-scm-change', 'alt+q', `config.better-git-vscode.dvorakMode && (${left})`, undefined],
			['better-git-vscode.previous-scm-change', 'alt+,', `!config.better-git-vscode.dvorakMode && ${right}`, undefined],
			['better-git-vscode.previous-scm-change', 'alt+w', `config.better-git-vscode.dvorakMode && ${right}`, undefined],
			['better-git-vscode.previous-scm-change', 'alt+z', `!config.better-git-vscode.dvorakMode && (${left})`, undefined],
			['better-git-vscode.previous-scm-change', 'alt+;', `config.better-git-vscode.dvorakMode && (${left})`, undefined],
			['better-git-vscode.stage-and-next-changed-file', 'shift+alt+.', `!config.better-git-vscode.dvorakMode && ${right}`, keyboard('period')],
			['better-git-vscode.stage-and-next-changed-file', 'shift+alt+v', `config.better-git-vscode.dvorakMode && ${right}`, keyboard('period')],
			['better-git-vscode.stage-and-next-changed-file', 'shift+alt+x', `!config.better-git-vscode.dvorakMode && (${left})`, keyboard('x')],
			['better-git-vscode.stage-and-next-changed-file', 'shift+alt+q', `config.better-git-vscode.dvorakMode && (${left})`, keyboard('x')],
			['better-git-vscode.stage-and-previous-changed-file', 'shift+alt+,', `!config.better-git-vscode.dvorakMode && ${right}`, keyboard('comma')],
			['better-git-vscode.stage-and-previous-changed-file', 'shift+alt+w', `config.better-git-vscode.dvorakMode && ${right}`, keyboard('comma')],
			['better-git-vscode.stage-and-previous-changed-file', 'shift+alt+z', `!config.better-git-vscode.dvorakMode && (${left})`, keyboard('z')],
			['better-git-vscode.stage-and-previous-changed-file', 'shift+alt+;', `config.better-git-vscode.dvorakMode && (${left})`, keyboard('z')]
		];
		const handAwareCommandIds = new Set([
			'better-git-vscode.next-scm-change',
			'better-git-vscode.previous-scm-change',
			'better-git-vscode.stage-and-next-changed-file',
			'better-git-vscode.stage-and-previous-changed-file'
		]);
		// Mouse transports tag these commands with a plain source string; everything else is a keyboard binding.
		const actual = (manifest.contributes?.keybindings as Array<{
			command: string;
			key: string;
			mac?: string;
			when?: string;
			args?: unknown;
		}>)
			.filter(binding => handAwareCommandIds.has(binding.command) && typeof binding.args !== 'string')
			.map(binding => [binding.command, binding.key, binding.when, binding.args]);

		assert.deepStrictEqual(actual, expected);
		const contributedKeybindings = manifest.contributes?.keybindings as Array<{ command: string; key: string; mac?: string }>;
		for (const binding of contributedKeybindings) {
			if (handAwareCommandIds.has(binding.command)) {
				assert.strictEqual(binding.mac, binding.key, `${binding.command} must use the same character mapping on macOS`);
				assert.ok(!binding.key.includes('['), `${binding.command} must not use printable scan codes under Dvorak - QWERTY Cmd`);
			}
		}
		assert.deepStrictEqual(
			contributedKeybindings.filter(binding =>
				binding.command === 'better-git-vscode.smart-forward' || binding.command === 'better-git-vscode.smart-back'),
			[],
			'smart mouse commands must never ship keyboard defaults in any layout'
		);
		const commands = manifest.contributes?.commands as Array<{ command: string; title: string }>;
		assert.strictEqual(
			commands.find(command => command.command === 'better-git-vscode.undo-last-stage-and-advance')?.title,
			'Undo the latest stage'
		);
		assert.strictEqual(
			commands.find(command => command.command === 'better-git-vscode.smart-back')?.title,
			'Smart back (next change in a review, else navigate back)'
		);
		assert.strictEqual(
			commands.find(command => command.command === 'better-git-vscode.smart-forward')?.title,
			'Smart forward (previous change in a review, else navigate forward)'
		);

		const revertBinding = (manifest.contributes?.keybindings as Array<{
			command: string;
			key: string;
			mac?: string;
			when?: string;
		}>).find(binding => binding.command === 'better-git-vscode.revert-and-save');
		assert.deepStrictEqual(revertBinding, {
			command: 'better-git-vscode.revert-and-save',
			key: 'alt+q',
			mac: 'alt+q',
			when: '!config.better-git-vscode.dvorakMode || config.better-git-vscode.navigationHands == right'
		}, 'Dvorak physical X Next navigation and Alt+Q revert must be mutually exclusive');
	});

	test('auto-add worktree on reveal defaults to enabled', () => {
		const extension = vscode.extensions.getExtension('EthanSK.better-git-vscode');
		assert.ok(extension, 'Better Git VS Code extension manifest was not loaded by the extension test host');
		const setting = extension.packageJSON.contributes?.configuration?.properties?.[
			'better-git-vscode.autoAddWorktreeOnReveal'
		];
		assert.ok(setting, 'autoAddWorktreeOnReveal setting is missing from package.json');
		assert.strictEqual(setting.default, true, 'autoAddWorktreeOnReveal must remain on by default');
	});

	test('tall-hunk line stepping defaults to ten while zero remains the auto-mode option', () => {
		const extension = vscode.extensions.getExtension('EthanSK.better-git-vscode');
		assert.ok(extension, 'Better Git VS Code extension manifest was not loaded by the extension test host');
		const setting = extension.packageJSON.contributes?.configuration?.properties?.[
			'better-git-vscode.hunkStagingLineStep'
		];
		assert.ok(setting, 'hunkStagingLineStep setting is missing from package.json');
		assert.strictEqual(setting.default, 10, 'within-hunk navigation must move ten logical lines by default');
		assert.strictEqual(setting.minimum, 0, 'explicit zero must remain valid for viewport-derived auto mode');
		assert.ok(String(setting.description).includes('0 for AUTO'));
	});

	test('automatic SCM tree-state management is off while manual collapse stays available', () => {
		const extension = vscode.extensions.getExtension('EthanSK.better-git-vscode');
		assert.ok(extension, 'Better Git VS Code extension manifest was not loaded by the extension test host');
		const experimentalSetting = extension.packageJSON.contributes?.configuration?.properties?.[
			'better-git-vscode.experimentalScmTreeStateManagement'
		];
		assert.ok(experimentalSetting, 'experimentalScmTreeStateManagement setting is missing from package.json');
		assert.strictEqual(
			experimentalSetting.default,
			false,
			'Better Git must leave automatic SCM tree-state management off by default'
		);
		assert.ok(
			String(experimentalSetting.description).includes('Exact mixed-state restoration is paused'),
			'the experimental setting must not claim that broken exact restoration is available'
		);

		const collapseSetting = extension.packageJSON.contributes?.configuration?.properties?.[
			'better-git-vscode.collapseWorktreesOnStartup'
		];
		assert.ok(collapseSetting, 'collapseWorktreesOnStartup setting is missing from package.json');
		assert.strictEqual(collapseSetting.default, false, 'force-collapse must remain off inside the experiment');
		assert.ok(
			String(collapseSetting.description).includes('exactly once'),
			'startup collapse must be documented as a one-shot operation'
		);

		const collapseCommand = (extension.packageJSON.contributes?.commands as Array<{
			command: string;
			enablement?: string;
			icon?: string;
		}>).find(command => command.command === 'better-git-vscode.collapse-worktrees');
		assert.ok(collapseCommand, 'collapse-worktrees command contribution is missing');
		assert.strictEqual(collapseCommand.icon, '$(collapse-all)', 'manual collapse must use the collapse-all toolbar icon');
		assert.strictEqual(
			collapseCommand.enablement,
			undefined,
			'manual collapse must remain enabled independently of startup automation'
		);

		const titleEntry = (extension.packageJSON.contributes?.menus?.['scm/title'] as Array<{
			command: string;
			group?: string;
			when?: string;
		}> | undefined)?.find(entry => entry.command === 'better-git-vscode.collapse-worktrees');
		assert.deepStrictEqual(
			titleEntry,
			{
				command: 'better-git-vscode.collapse-worktrees',
				group: 'navigation@-3',
				when: 'scmProvider == git'
			},
			'manual collapse must remain a one-click action beside the AI sparkle in Git Source Control headers'
		);

		const paletteEntry = (extension.packageJSON.contributes?.menus?.commandPalette as Array<{
			command: string;
			when?: string;
		}> | undefined)?.find(entry => entry.command === 'better-git-vscode.collapse-worktrees');
		assert.notStrictEqual(
			paletteEntry?.when,
			'false',
			'manual collapse must not be hidden from the Command Palette'
		);
	});
});
