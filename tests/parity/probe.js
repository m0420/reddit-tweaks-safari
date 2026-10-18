// Runs in the page of a browser that has the extension installed and returns a JSON string
// describing which parts of the extension are active. It must stay ASCII-only and side-effect free.
(() => {
	const all = selector => Array.from(document.querySelectorAll(selector));
	const count = selector => all(selector).length;
	const sorted = iterable => Array.from(new Set(iterable)).sort();
	// Classes that depend on what the browser has stored (e.g. visited threads), not on how the extension behaves
	const stateful = new Set(['res-hasNewComments']);

	const things = all('.thing[data-fullname]').map(t => t.dataset.fullname);
	const markers = all('.NERPageMarker');
	const commentsLink = document.querySelector('.thing .comments');

	return JSON.stringify({
		url: location.href,
		loggedIn: document.body.classList.contains('loggedin'),
		// strict: sets that must be identical in every browser
		strict: {
			resActive: document.documentElement.classList.contains('res') && document.body.classList.contains('res'),
			bodyClasses: sorted(Array.from(document.body.classList).filter(c => c === 'res' || c.startsWith('res-'))),
			ids: sorted(all('[id^=RES]').map(e => e.id)),
			classes: sorted(all('[class*="res-"], [class*="RES"]').flatMap(e => Array.from(e.classList).filter(c => /^res-|^RES/.test(c) && !stateful.has(c)))),
			settingsConsoleFrame: count('#RESConsoleContainer iframe, iframe[src*="extension"]') > 0 || location.hash.startsWith('#res:settings'),
		},
		// soft: counts that depend on content; only their presence (zero or not) must match
		soft: {
			things: things.length,
			uniqueThings: new Set(things).size,
			nerPages: markers.length,
			userTags: count('.userTagLink'),
			expandos: count('.expando-button'),
			expandedMedia: count('.res-media, .res-expando-box:not([hidden])'),
			selectedEntries: count('.entry.res-selected'),
			comments: count('.comment'),
			filterlines: count('.res-filterline'),
			shortcuts: count('#RESShortcuts a'),
		},
		firstCommentsHref: commentsLink ? commentsLink.href : null,
	});
})()
