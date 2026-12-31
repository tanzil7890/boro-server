# App icon source

`brand/` holds the vector sources of Boro's icon. Every picture of the brand in this
repository is drawn from them. The mark is the face in the name: the two o's of "boro" are
eyes that look up, and the r between them is the nose.

- `boro-icon.svg`: the Mac plate, with its own shape, margin and shadow. The same file
  as the Mac app's `Resources/icon/boro-icon.svg`.
- `boro-icon-square.svg`: the same picture filling a square, for places that cut their
  own shape (iOS, Android, install icons) and for the rounded browser marks.
- `boro-icon-background.svg`: the backdrop alone (Android's background layer, link previews).
- `boro-mark.svg`: the mark alone in its dark ink, on nothing (Android's foreground layer).
  On a dark page use the rounded icon instead.
- `boro-mark-mono.svg`: the mark in one colour (Android's themed icon, notification icons,
  the desktop menu bar).

`Boro.icon` is the file Apple's Icon Composer opens (Xcode 26 or newer) for macOS and iOS.
Its one layer, `Assets/boro.png`, is exported from `boro-icon-square.svg`. macOS packaging
compiles it into a Tahoe asset catalog and generates the legacy ICNS fallback. Expo copies
the same file into the iOS project.

Run `pnpm --filter @boro/ui-tokens export:brand` after changing a source. It writes the web
favicons, install icons and link preview, the phone app's icon, Android layers, splash and
notification icon, the desktop icons and menu bar picture, Exact's icon, logo and splash, the
extension's icon, and the Icon Composer layer. Android supplies its own mask; never bake Mac
corners, a rim, or an outer shadow into its layers.

## Alternate app icons

There are none at present: `APP_ICONS` (`packages/contracts/src/clients/app-icons.ts`) lists only
the default, so no screen offers a choice. To add one, put a 512-pixel opaque square named by its
id in `app-icons/` here, add the id to `APP_ICONS` with a label, and run
`pnpm --filter @boro/ui-tokens export:app-icons`: it writes the desktop Dock and taskbar files,
the 180-pixel mobile images the iOS build resizes into its alternate icon sets, and the web
picker thumbnails. The same command redraws the default's copies after the brand export.

## Animated vector avatars

A bot's animated avatar is Boro's bot character, drawn in the bot's colour from
SVG paths and gradients in the shared `logo-avatar-art.ts` definition: the dome, the antenna
with its spark, the eyes and the two paws. The spark is yellow at rest, blue while the bot
works and orange when it waits for you. No raster picture is embedded or loaded by the
vector renderer.
