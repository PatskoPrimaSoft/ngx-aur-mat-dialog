# ngx-aur-mat-dialog

Angular Material dialog layout with sticky headers and footers, scrollable content, actions and stepper examples.

See the [package guide](projects/ngx-aur-mat-dialog/README.md) for installation, usage and keyboard behavior.

## Development

```sh
npm ci
npm start
```

The demo uses the library source directly. To run the browser tests and build both projects, use the following commands with Chrome installed.

```sh
npm test -- --watch=false --browsers=DialogChrome
npm run build_lib
npm run build -- demo --configuration production
```

Edit global styles in `projects/ngx-aur-mat-dialog/src/lib/aur-dialog-style.scss`. Run `npm run styles` and include the generated CSS with the source so direct Angular CLI builds can copy it. Use `npm run styles:check` to check for stale CSS.

Run `npm run package` to build a local tarball in `dist/ngx-aur-mat-dialog`.
