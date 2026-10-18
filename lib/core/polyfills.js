/* @flow */

// Safari does not implement requestIdleCallback
if (typeof window.requestIdleCallback === 'undefined') {
	window.requestIdleCallback = (callback: ({| didTimeout: boolean, timeRemaining: () => number |}) => mixed) => setTimeout(() => callback({ didTimeout: false, timeRemaining: () => 0 }), 1);
}
