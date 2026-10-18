/* @flow */

import { sendMessage } from './messaging';
import { openNewTab } from './tabs';

export function download(url: string, filename?: string) {
	// resolve relative URLs
	const absoluteUrl = new URL(url, location.href).href;

	if (process.env.BUILD_TARGET === 'safari') {
		downloadViaBlob(absoluteUrl, filename);
		return;
	}

	// Firefox and Chrome <a download> is same-origin only
	sendMessage('download', { url: absoluteUrl, filename });
}

// Safari has no downloads API; `<a download>` is honored for blob URLs
async function downloadViaBlob(url: string, filename?: string) {
	let blobUrl;
	try {
		blobUrl = URL.createObjectURL(await (await fetch(url)).blob());
	} catch (e) {
		// The host may disallow cross-origin reads; let the user save from the browser instead
		openNewTab(url);
		return;
	}

	const a = document.createElement('a');
	a.href = blobUrl;
	a.download = filename || '';
	a.click();
	setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}
