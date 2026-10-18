/* @flow */

import { sendMessage } from './messaging';
import { isPrivateBrowsing } from './privateBrowsing';

// Safari has no history API
export const isHistorySupported: boolean = process.env.BUILD_TARGET !== 'safari';

export async function addURLToHistory(url: string): Promise<void> {
	if (!isHistorySupported || isPrivateBrowsing()) return;

	await sendMessage('addURLToHistory', url);
}

export function isURLVisited(url: string): Promise<boolean> {
	if (!isHistorySupported) return Promise.resolve(false);

	return sendMessage('isURLVisited', url);
}
