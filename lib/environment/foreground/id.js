/* @flow */

export function getExtensionId(): string {
	return chrome.runtime.id;
}

// Safari requires `this` to be bound
export const getURL = (path: string): string => chrome.runtime.getURL(path);

export const getOptionsURL = (hash: string = '') => new URL(hash, getURL('options.html'));
export const isOptionsPage = () => location.origin === getOptionsURL().origin;
