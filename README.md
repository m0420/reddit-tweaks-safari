# Reddit Tweaks for Safari (Unofficial)

> **This is an unofficial, independent fork.**
> It is **not affiliated with, endorsed by, or supported by** the maintainers or contributors of Reddit Enhancement Suite ("RES"), Reddit, Inc., or Apple Inc.
> Please do not report problems with this fork to the upstream project, its subreddits, or its Discord server. Use the issues of this repository instead.

This project is a Safari web extension for **macOS 27 / Safari 27** for use on **old.reddit.com**. It is a port of the open-source code of [Reddit Enhancement Suite](https://github.com/honestbleeps/Reddit-Enhancement-Suite) (upstream version 5.26.3, commit `66fa21ed`), which has no Safari build. In line with the upstream maintainer's request, this fork uses a different name, and **no prebuilt binaries are distributed**; you build it yourself.

## What is different from upstream

- New `safari` build target (`build.js`, `safari/manifest.json`) and an Xcode project (`safari/RES.xcodeproj`) that wraps the built extension in a macOS app.
- Adaptations to Safari's WebExtension implementation (all in `lib/environment` unless noted):
  - `chrome.*` calls are made with their proper `this`, which Safari requires.
  - `requestIdleCallback` polyfill (`lib/core/polyfills.js`).
  - Downloads use a blob link instead of the unavailable `downloads` API.
  - Safari has no `history` API: the "Visited" filter is disabled and visited-link lookups report "not visited".
  - Silent OAuth is skipped (Safari hides background requests from `webRequest` and does not send cookies with them); the interactive popup flow is used.
- Everything else is unchanged upstream code under the same license.

## Status and limitations

Checked by hand on macOS 27.0.1 / Safari 27.0.1: loading on old.reddit.com, shortcuts bar, settings console, dark mode, filters (NSFW and others, basic filter builder), inline image/video expansion, downloads.

**Not tested:** backup/restore with Dropbox, Google Drive, and OneDrive; the account switcher with a second account; optional site permissions for third-party image hosts; the new Reddit design; Mac App Store or notarized distribution.

Things you should know:

- **Third-party services of the upstream project.** The backup providers' OAuth sign-in uses the redirect page `https://redditenhancementsuite.com/oauth` and the upstream project's OAuth client IDs. This fork does not control those services and they may change or stop working. The announcements module also reads the upstream project's subreddit.
- Safari enables extensions per website and per profile: allow the extension on `reddit.com` in Safari Settings → Extensions.
- old.reddit.com is only reachable when logged in.
- The app icon is currently the upstream project's icon.

## Building

Requirements: macOS 27, Xcode 27, Node.js 26, Yarn 4 via [Corepack](https://github.com/nodejs/corepack) (`npm install -g corepack && corepack enable`), an Apple developer team (a free personal team works for local use).

```sh
yarn
RES_SAFARI_TEAM=<your team id> yarn build-safari-app
open dist/safari-app/Build/Products/Release/RES.app
```

Then enable the extension in Safari Settings → Extensions. See [DEPLOY.md](/DEPLOY.md#safari) for distribution notes and [CONTRIBUTING.md](/CONTRIBUTING.md) for the general build commands.

## AI disclosure

This section is a voluntary transparency statement. It is made in the spirit of the transparency goals of the EU AI Act (Regulation (EU) 2024/1689, cf. Art. 50). It does not claim that any obligation of that regulation applies to this project, nor legal conformity.

- **AI-assisted parts:** The changes that make up this fork (Safari build target and manifest, Xcode project and container app, Safari-specific adaptations in `lib/`, `DEPLOY.md` section, and this README and other fork-specific documentation) were written by an AI coding assistant, [Claude Code](https://www.anthropic.com/claude-code) by Anthropic (models Claude Sonnet 5.5, Sonnet 5.6 and Haiku 5.5), working on the instructions of the repository owner ([@m0420](https://github.com/m0420)).
- **Human involvement:** The repository owner directed the work, ran the resulting builds, and tested them by hand in Safari as listed under "Status and limitations". Not every code path was reviewed or tested.
- **Not AI-generated:** The remaining code is the upstream project's code, written by its contributors before this fork. This fork does not know whether upstream contributors used AI tools.
- **No AI in the product:** The extension contains no AI model, does not send data to AI services, and adds no data collection beyond upstream's.
- **Warranty:** AI-generated code can contain mistakes. As stated in the license, the software is provided without warranty.

## License

[GNU GPLv3](/LICENSE). The original copyright and license notices are retained, and the changes of this fork are released under the same license. Upstream's contributors are credited in the [git history](https://github.com/honestbleeps/Reddit-Enhancement-Suite/graphs/contributors).

## Changelog

The [`changelog/`](/changelog) directory contains the upstream project's changelog up to version 5.24.11. This fork does not maintain a separate changelog yet.
