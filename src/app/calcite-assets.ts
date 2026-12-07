import { setAssetPath } from '@esri/calcite-components/dist/components'

// Assets are vendored into public/assets instead of loaded from the ArcGIS CDN:
// the app must work offline, GitHub Pages serves it under a base path, and an
// author's browser should make no third-party requests. See SPEC.md §3.1.
//
// The path is BASE_URL, *not* `${BASE_URL}assets/` as the Get started docs show:
// in 5.2.2 the runtime resolves suffixes that already start with `assets/`
// against it (@arcgis/lumina `getAssetPath`), so including the directory yields
// requests to `assets/assets/...`. The directory must still be named `assets`.
//
// This lives in its own module so it is evaluated before any component module,
// which would otherwise resolve its assets against the CDN default.
setAssetPath(import.meta.env.BASE_URL)
