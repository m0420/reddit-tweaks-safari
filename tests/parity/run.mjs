/* @noflow */
/* eslint import/no-nodejs-modules: 0, import/extensions: 0, no-await-in-loop: 0 */

// Parity harness: runs the same scenarios in several browsers that have the extension installed and
// compares the structure of what the extension did to the page (see probe.js), not the page content.
// Browsers are driven through AppleScript, so it only runs on macOS. Both need to allow JavaScript from
// Apple Events (Safari: Settings > Developer; Chromium/Chrome: View > Developer).

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import * as commander from 'commander';

const exec = promisify(execFile);
const here = path.dirname(new URL(import.meta.url).pathname);
const probe = path.join(here, 'probe.js');

const options = commander.program
	.option('--browsers <list>', 'browsers to run, separated by comma (safari, chrome)', 'safari,chrome')
	.option('--against <name>', 'compare the browsers run with the latest saved snapshot of this one instead')
	.option('--scenarios <list>', 'only run these scenarios, separated by comma')
	.option('--safari-window <prefix>', 'name prefix of the Safari window (profile) to open tabs in', process.env.PARITY_SAFARI_WINDOW || 'Claude')
	.option('--chrome-app <name>', 'application name of Chrome/Chromium', process.env.PARITY_CHROME_APP || 'Chromium')
	.parse(process.argv)
	.opts();

const sleep = ms => new Promise(resolve => { setTimeout(resolve, ms); });
const q = s => String(s).replaceAll('\\', '\\\\').replaceAll('"', '\\"');

async function osa(script) {
	try {
		const { stdout } = await exec('osascript', ['-e', script], { timeout: 60000 });
		return stdout.trim();
	} catch (e) {
		throw new Error(`${e.stderr || e.message}`.trim());
	}
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'res-parity-'));
let tmpCount = 0;
const jsFile = js => {
	const file = path.join(tmpDir, `${tmpCount++}.js`);
	fs.writeFileSync(file, js);
	return file;
};

// Each driver opens a tab and returns a handle with the page-level operations
const drivers = {
	async safari() {
		const prefix = options.safariWindow;
		const id = await osa(`tell application "Safari"
			set w to missing value
			repeat with x in windows
				if name of x starts with "${q(prefix)}" then
					set w to x
					exit repeat
				end if
			end repeat
			if w is missing value then error "No Safari window with a name starting with '${q(prefix)}'"
			return id of w
		end tell`);
		const tab = `current tab of window id ${id}`;
		return {
			open: url => osa(`tell application "Safari" to tell window id ${id} to set current tab to (make new tab with properties {URL:"${q(url)}"})`),
			navigate: url => osa(`tell application "Safari" to set URL of ${tab} to "${q(url)}"`),
			run: file => osa(`tell application "Safari" to return do JavaScript (read POSIX file "${q(file)}" as «class utf8») in ${tab}`),
			close: () => osa(`tell application "Safari" to close ${tab}`),
		};
	},
	async chrome() {
		const app = options.chromeApp;
		const id = await osa(`tell application "${q(app)}" to return id of front window`);
		const tab = `active tab of window id ${id}`;
		return {
			open: async url => {
				await osa(`tell application "${q(app)}" to tell window id ${id}
					make new tab with properties {URL:"${q(url)}"}
					set active tab index to (count of tabs)
				end tell`);
			},
			navigate: url => osa(`tell application "${q(app)}" to set URL of ${tab} to "${q(url)}"`),
			run: file => osa(`tell application "${q(app)}" to return execute ${tab} javascript (read POSIX file "${q(file)}" as «class utf8»)`),
			close: () => osa(`tell application "${q(app)}" to close ${tab}`),
		};
	},
};

const scrollToEnd = { js: 'window.scrollTo(0, document.body.scrollHeight); 1', wait: 5000 };

const scenarios = [
	{ name: 'home', url: 'https://old.reddit.com/' },
	{ name: 'subreddit', url: 'https://old.reddit.com/r/programming/' },
	{ name: 'never-ending-reddit', url: 'https://old.reddit.com/r/programming/', steps: [scrollToEnd, scrollToEnd, scrollToEnd, scrollToEnd] },
	// The all-time top thread is as stable as a thread can be, so every browser ends up on the same comments page
	{ name: 'top-of-all-time', url: 'https://old.reddit.com/r/programming/top/?t=all' },
	{ name: 'comments', url: ctx => ctx['top-of-all-time'] && ctx['top-of-all-time'].firstCommentsHref },
	{
		name: 'settings-console',
		url: 'https://old.reddit.com/r/programming/',
		steps: [
			{ js: 'var b = document.querySelector(\'#RESSettingsButton\'); if (b) b.click(); 1', wait: 1500 },
			{ js: 'var s = document.querySelector(\'#SettingsConsole\'); if (s) s.click(); 1', wait: 5000 },
		],
	},
	{
		name: 'keyboard-navigation',
		url: 'https://old.reddit.com/r/programming/',
		steps: [{ js: 'document.dispatchEvent(new KeyboardEvent(\'keydown\', { key: \'j\', keyCode: 74, which: 74, bubbles: true })); 1', wait: 1500 }],
	},
	{
		name: 'inline-media',
		url: 'https://old.reddit.com/r/pics/',
		steps: [{ js: 'var b = document.querySelector(\'.thing .expando-button.collapsed.image, .thing .expando-button.collapsed.video\'); if (b) b.click(); 1', wait: 5000 }],
	},
];

// Errors that no scenario can recover from
const isSetupError = e => /Apple Events|turned off|No Safari window/.test(e.message);

async function pageReady(driver) {
	// The extension marks the page when it has initialised; give up after a while so a missing extension is reported
	const check = jsFile('document.readyState === \'complete\' && !!document.body && document.body.classList.contains(\'res\') ? \'ready\' : \'waiting\'');
	for (const attempt of Array(30).keys()) {
		const state = await driver.run(check).catch(e => {
			if (isSetupError(e)) throw e;
			return 'waiting';
		});
		if (state === 'ready' || attempt === 29) break;
		await sleep(1000);
	}
	// Large pages keep being modified for a while; wait until the number of elements has stopped changing
	const countElements = jsFile('document.getElementsByTagName("*").length');
	let previous = -1;
	let stable = 0;
	for (const attempt of Array(40).keys()) {
		const current = await driver.run(countElements);
		stable = current === previous ? stable + 1 : 0;
		previous = current;
		if (stable >= 3 || attempt === 39) break;
		await sleep(1000);
	}
}

async function runScenario(driver, scenario, context) {
	const url = typeof scenario.url === 'function' ? scenario.url(context) : scenario.url;
	if (!url) return { skipped: 'no URL could be determined' };

	await driver.open(url);
	try {
		await pageReady(driver);
		for (const step of scenario.steps || []) {
			await driver.run(jsFile(step.js));
			await sleep(step.wait);
		}
		return JSON.parse(await driver.run(probe));
	} finally {
		await driver.close().catch(() => {});
	}
}

async function runBrowser(name, selected) {
	const driver = await drivers[name]();
	const context = {};
	const results = {};
	for (const scenario of selected) {
		process.stdout.write(`${name}: ${scenario.name} ... `);
		try {
			results[scenario.name] = await runScenario(driver, scenario, context);
			context[scenario.name] = results[scenario.name];
			console.log(results[scenario.name].skipped ? `skipped (${results[scenario.name].skipped})` : 'done');
		} catch (e) {
			results[scenario.name] = { error: e.message };
			console.log(`failed (${e.message})`);
			if (isSetupError(e)) break;
		}
	}
	return results;
}

const setDiff = (a, b) => a.filter(v => !b.includes(v));

function compareFacts(a, b) {
	const differences = [];
	const info = [];
	if (a.loggedIn !== b.loggedIn) differences.push(`loggedIn: ${a.loggedIn} vs ${b.loggedIn}`);
	for (const key of Object.keys({ ...a.strict, ...b.strict })) {
		const x = a.strict[key];
		const y = b.strict[key];
		if (Array.isArray(x) && Array.isArray(y)) {
			const [onlyA, onlyB] = [setDiff(x, y), setDiff(y, x)];
			if (onlyA.length) differences.push(`${key}: only in first: ${onlyA.join(', ')}`);
			if (onlyB.length) differences.push(`${key}: only in second: ${onlyB.join(', ')}`);
		} else if (x !== y) {
			differences.push(`${key}: ${x} vs ${y}`);
		}
	}
	for (const key of Object.keys({ ...a.soft, ...b.soft })) {
		const [x, y] = [a.soft[key], b.soft[key]];
		if ((x > 0) !== (y > 0)) differences.push(`${key}: ${x} vs ${y} (present in only one)`);
		else if (x !== y) info.push(`${key}: ${x} vs ${y}`);
	}
	return { differences, info };
}

function buildReport(firstName, first, secondName, second) {
	let failures = 0;
	const lines = [`# Parity report: ${firstName} vs ${secondName}`, ''];
	lines.push('| Scenario | Result | Differences |', '| --- | --- | --- |');
	const details = [];
	for (const name of Object.keys({ ...first, ...second })) {
		const [a, b] = [first[name], second[name]];
		const broken = [a, b].map((r, i) => r && (r.error || r.skipped) && `${i ? secondName : firstName}: ${r.error || r.skipped}`).filter(Boolean);
		// Reddit sends a logged-out browser to its login page; nothing can be compared there
		[a, b].forEach((r, i) => { if (r && r.url && r.url.includes('/login/')) broken.push(`${i ? secondName : firstName}: redirected to the login page`); });
		if (!a || !b || broken.length) {
			failures++;
			lines.push(`| ${name} | not compared | ${broken.join('; ') || 'missing'} |`);
			continue;
		}
		const { differences, info } = compareFacts(a, b);
		if (differences.length) failures++;
		lines.push(`| ${name} | ${differences.length ? `${differences.length} difference(s)` : 'identical'} | ${differences.length ? differences.length : 0} |`);
		details.push(`## ${name}`, '', ...(differences.length ? differences.map(d => `- **${d}**`) : ['- structure is identical']), ...info.map(i => `- (info) ${i}`), '');
	}
	return { text: [...lines, '', ...details].join('\n'), failures };
}

const names = options.browsers.split(',');
const selected = scenarios.filter(s => !options.scenarios || options.scenarios.split(',').includes(s.name));
const outDir = path.join(here, '../../dist/parity');
const stamp = new Date().toISOString().replaceAll(':', '-');
fs.mkdirSync(path.join(outDir, 'latest'), { recursive: true });
fs.mkdirSync(path.join(outDir, stamp), { recursive: true });

const results = {};
for (const name of names) {
	if (!drivers[name]) throw new Error(`Unknown browser: ${name}`);
	results[name] = await runBrowser(name, selected);
	for (const dir of [stamp, 'latest']) fs.writeFileSync(path.join(outDir, dir, `${name}.json`), JSON.stringify(results[name], null, 2));
}

if (options.against) {
	results[options.against] = JSON.parse(fs.readFileSync(path.join(outDir, 'latest', `${options.against}.json`), 'utf8'));
	names.unshift(options.against);
}

if (names.length < 2) {
	console.log(`\nSnapshot saved to dist/parity/latest/${names[0]}.json`);
} else {
	const { text, failures } = buildReport(names[0], results[names[0]], names[1], results[names[1]]);
	fs.writeFileSync(path.join(outDir, stamp, 'report.md'), text);
	console.log(`\n${text}\n\nReport written to dist/parity/${stamp}/report.md`);
	process.exitCode = failures ? 1 : 0;
}
fs.rmSync(tmpDir, { recursive: true, force: true });
