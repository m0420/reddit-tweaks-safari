/* @flow */

import { apiToPromise } from '../utils/api';
import { addListener } from './messaging';

addListener('loadScript', async ({ url }, { tab: { id: tabId }, frameId }) => {
	await apiToPromise((details, callback) => chrome.scripting.executeScript(details, callback))({
		target: { tabId, frameIds: [frameId] },
		files: [url],
	});
});
