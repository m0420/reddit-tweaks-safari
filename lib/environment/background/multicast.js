/* @flow */

import { apiToPromise } from '../utils/api';
import { addListener, sendMessage } from './messaging';

addListener('multicast', async ({ name, args, crossContext }, sender) => {
	// Firefox has more than just (non)incognito, so we must limit to each cookieStoreId.
	const CONTEXT_KEY = process.env.BUILD_TARGET === 'firefox' ? 'cookieStoreId' : 'incognito';

	const redditTabs = await apiToPromise((query, callback) => chrome.tabs.query(query, callback))({ url: 'https://*.reddit.com/*', status: 'complete' });
	const nonSelfTabsInSameContext = redditTabs
		.filter(tab => (
			(sender.frameId || tab.id !== sender.tab.id) &&
			(crossContext || tab[CONTEXT_KEY] === sender.tab[CONTEXT_KEY])
		));

	// Tabs where RES isn't running (e.g. excluded pages) have no listener and must not fail the broadcast
	// $FlowIssue Promise.allSettled
	return Promise.allSettled(nonSelfTabsInSameContext.map(({ id: tabId }) => sendMessage('multicast', { name, args }, tabId)));
});
