/* @flow */

import { addListener, sendMessage } from './messaging';

const isFirefox = process.env.BUILD_TARGET === 'firefox';
const action = isFirefox ? chrome.pageAction : chrome.action;

action.onClicked.addListener(tab => {
	sendMessage('pageActionClick', undefined, tab.id);
});

addListener('pageAction', ({ operation, state }, { tab }) => {
	switch (operation) {
		case 'show':
			if (isFirefox) action.show(tab.id); else action.enable(tab.id);
			action.setIcon({
				tabId: tab.id,
				path: {
					'19': state ? 'css-on-small.png' : 'css-off-small.png', // eslint-disable-line quote-props
					'38': state ? 'css-on.png' : 'css-off.png', // eslint-disable-line quote-props
				},
			});
			action.setTitle({
				tabId: tab.id,
				title: state ? 'Subreddit Style On' : 'Subreddit Style Off',
			});
			break;
		case 'hide':
			if (isFirefox) action.hide(tab.id); else action.disable(tab.id);
			break;
		default:
			throw new Error(`Invalid action operation: ${operation}`);
	}
});
