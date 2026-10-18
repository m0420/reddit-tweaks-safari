# Browser parity harness

Runs the same scenarios in two browsers that have the extension installed and compares what the extension did to the page: which modules are active (`res-*` body classes, element IDs and classes), whether the settings console opens, how many pages Never-Ending Reddit loaded, and so on. It does not compare Reddit's content, because that differs on every load.

Needs macOS, a logged-in old.reddit.com session in both browsers, and in each browser "Allow JavaScript from Apple Events" (Safari: Settings → Developer; Chromium/Chrome: View → Developer).

```sh
# run both browsers and print the report
node tests/parity/run.mjs --browsers safari,chrome

# record one browser now, compare later against it
node tests/parity/run.mjs --browsers chrome
node tests/parity/run.mjs --browsers safari --against chrome
```

Options: `--scenarios home,subreddit`, `--safari-window <name prefix of the Safari profile window>` (default `Claude`, or `PARITY_SAFARI_WINDOW`), `--chrome-app <application name>` (default `Chromium`, or `PARITY_CHROME_APP`). Tabs are opened in the front Chrome window and in the first Safari window with the given name prefix, and closed afterwards. Snapshots and reports are written to `dist/parity/`. The exit code is 1 if the structures differ.

Scenarios and the facts being collected are in `run.mjs` and `probe.js`.
