/* @flow */

import { apiToPromise } from '../utils/api';
import { addListener } from './messaging';

addListener('permissions', handleMessage);

export function handleMessage({ operation, permissions, origins, dataCollection }: any): Promise<any> {
	if (process.env.BUILD_TARGET === 'firefox' && dataCollection) {
		switch (operation) {
			case 'contains':
				return apiToPromise(callback => chrome.permissions.getAll(callback))()
					.then(({ data_collection: granted = [] }) => dataCollection.every(permission => granted.includes(permission)));
			case 'request':
				return apiToPromise((request, callback) => chrome.permissions.request(request, callback))({ data_collection: dataCollection })
					.catch(() => makePromptWindow({ dataCollection }));
			default:
				throw new Error(`Invalid permissions operation: ${operation}`);
		}
	}

	switch (operation) {
		case 'contains':
			return apiToPromise((query, callback) => chrome.permissions.contains(query, callback))({ permissions, origins });
		case 'request':
			return apiToPromise((request, callback) => chrome.permissions.request(request, callback))({ permissions, origins })
				.catch(() => makePromptWindow({ permissions, origins }));
		default:
			throw new Error(`Invalid permissions operation: ${operation}`);
	}
}

async function makePromptWindow({ permissions, origins, dataCollection }: {
	permissions?: any,
	origins?: any,
	dataCollection?: any,
	...
}) {
	const url = new URL('prompt.html', location.origin);
	if (dataCollection) {
		url.searchParams.set('dataCollection', JSON.stringify(dataCollection));
	} else {
		// $FlowFixMe[incompatible-type] JSON.stringify(undefined) is coerced to 'undefined'
		url.searchParams.set('permissions', JSON.stringify(permissions));
		// $FlowFixMe[incompatible-type] JSON.stringify(undefined) is coerced to 'undefined'
		url.searchParams.set('origins', JSON.stringify(origins));
	}

	const width = 630;
	const height = 255;

	// Get the current window's dimensions and calculate center position
	const { width: screenWidth, height: screenHeight } = await chrome.windows.getCurrent() || { width: 1920, height: 1080 };
	const left = Math.floor(screenWidth / 2 - width / 2);
	const top = Math.floor(screenHeight / 2 - height / 2);

	const { tabs: [{ id }] } = await apiToPromise((details, callback) => chrome.windows.create(details, callback))({ url: url.href, type: 'popup', width, height, left, top });

	return new Promise(resolve => {
		function updateListener(tabId: number, updates: { url?: string, ... }) {
			if (tabId !== id) return;

			const url = updates.url && new URL(updates.url);
			if (url && url.searchParams.has('result')) {
				stopListening();
				const result = url.searchParams.get('result');
				if (!result) return;
				resolve(JSON.parse(result));
				apiToPromise((tabId, callback) => chrome.tabs.remove(tabId, callback))(id);
			}
		}

		function removeListener(tabId: number) {
			if (tabId !== id) return;
			stopListening();
			resolve(false);
		}

		function stopListening() {
			chrome.tabs.onUpdated.removeListener(updateListener);
			chrome.tabs.onRemoved.removeListener(removeListener);
		}

		chrome.tabs.onUpdated.addListener(updateListener);
		chrome.tabs.onRemoved.addListener(removeListener);
	});
}
