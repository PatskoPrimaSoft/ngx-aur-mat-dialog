# ngx-aur-mat-dialog

An Angular Material dialog layout with a title, close button, loading indicator, scrollable content, sticky sections and an optional action bar.

## Installation

Use Angular 21.2.27 or later in the 21.x series with Angular Material and CDK 21.2.14 or later in the 21.x series.

```sh
npm install ngx-aur-mat-dialog
```

Include your Angular Material theme and import the dialog stylesheet in your global styles.

```css
@import 'ngx-aur-mat-dialog/styles/aur-dialog-style.css';
```

The default close icon uses the Material Icons font. Include it in your application if you use the default Material icon setup.

## Example

```ts
import {Component, inject} from '@angular/core';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import {AurDialogModule} from 'ngx-aur-mat-dialog';

@Component({
  imports: [AurDialogModule, MatDialogModule],
  template: `
    <aur-dialog title="Import records" alignActions="end">
      <p aurDialogContent>Import the selected records?</p>
      <button aurDialogActions mat-dialog-close>Cancel</button>
      <button aurDialogActions [mat-dialog-close]="true">Import</button>
    </aur-dialog>
  `
})
export class ImportDialog {}

@Component({
  selector: 'app-import',
  imports: [AurDialogModule],
  template: '<button (click)="open()">Import records</button>'
})
export class ImportButton {
  private readonly dialog = inject(MatDialog);

  open() {
    this.dialog.open(ImportDialog, {width: '420px'}).afterClosed()
      .subscribe(result => {
        if (result === true) {
          // Start the import.
        }
      });
  }
}
```

Use `aurDialogTitle` for a custom heading. Place `aurDialogStickyHeader` and `aurDialogStickyFooter` alongside `aurDialogContent` to keep them visible during scrolling. Set `[showActions]="false"` to hide the action bar or `[showSpinner]="true"` to indicate loading.

## Accessibility and focus

Without an explicit height or maximum height, the dialog grows with its content up to 90% of the viewport height or 760px, whichever is smaller. Set `height` or `maxHeight` in `MatDialog.open()` for a custom size. Keep enough space for the title, sticky sections and actions.

Overflowing text can be reached with Tab and scrolled with the arrow keys or Page Up and Page Down. The dialog skips the extra Tab stop when the content fits or already includes a tabbable control.

Provide a meaningful title or set `ariaLabel` when opening the dialog. Use `closeAriaLabel` and `loadingAriaLabel` to localize the built-in controls. The close button falls back to `closeTooltip` and then "Close dialog". The loading indicator defaults to "Loading".

The close icon is outside the Tab sequence. Include a keyboard-accessible close action, especially when disabling Escape.

AurDialogModule supplies Material defaults with `autoFocus: false` for all MatDialog instances using that provider. Focus starts on the dialog container and returns to the opener on close. Override individual settings in `open()`, for example `{autoFocus: 'first-tabbable'}`. If you provide MAT_DIALOG_DEFAULT_OPTIONS at application level, spread `new MatDialogConfig()` before setting your overrides to retain Material defaults.
