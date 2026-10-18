# All browsers

1. Run [`yarn build --env browsers=all`](/CONTRIBUTING.md#build-commands).

## Chrome

https://developer.chrome.com/webstore/publish

1. Upload `chrome.zip` to https://chrome.google.com/webstore/developer/dashboard

## Firefox

https://developer.mozilla.org/en-US/Add-ons/Distribution

1. Upload `firefox.zip` to https://addons.mozilla.org/en-US/developers/addon/submit/1

## Edge 

https://docs.microsoft.com/microsoft-edge/extensions-chromium/publish/publish-extension

1. Upload `chrome.zip` to https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview

## Safari

Safari extensions are shipped inside a macOS app (`safari/RES.xcodeproj`), which embeds the extension built into `dist/safari`.

1. Set `RES_SAFARI_TEAM` to your Apple developer team ID and run `yarn build-safari-app`.
2. The app is written to `dist/safari-app/Build/Products/Release/RES.app`. Open it once, then enable the extension in Safari Settings → Extensions and allow it on reddit.com.
3. For distribution, archive the `RES` scheme in Xcode and upload it to the Mac App Store, or sign it with a Developer ID certificate and notarize it.
