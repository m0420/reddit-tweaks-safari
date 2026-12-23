/* @flow */

// Safari does not implement requestIdleCallback
if (typeof window.requestIdleCallback === 'undefined') {
	(window as any).requestIdleCallback = (callback: ({| didTimeout: boolean, timeRemaining: () => number |}) => unknown) => setTimeout(() => callback({ didTimeout: false, timeRemaining: () => 0 }), 1);
}
