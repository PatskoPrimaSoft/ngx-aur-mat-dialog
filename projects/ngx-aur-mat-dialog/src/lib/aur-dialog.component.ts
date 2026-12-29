import {DialogRef} from '@angular/cdk/dialog';
import {ChangeDetectionStrategy, Component, DestroyRef, inject, Input, Renderer2} from '@angular/core';
import {AurDialogBaseComponent} from "./scrollable/base/ngx-aur-mat-dialog-base/aur-dialog-base.component";

@Component({
  selector: 'aur-dialog',
  templateUrl: './aur-dialog.component.html',
  styleUrls: ['./aur-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class AurDialogComponent extends AurDialogBaseComponent {
  @Input() closeAriaLabel = '';
  @Input() loadingAriaLabel = 'Loading';

  constructor() {
    super();

    const overlay = inject(DialogRef, {optional: true})?.overlayRef;
    if (!overlay) {
      return;
    }

    const renderer = inject(Renderer2);
    const backdrop = overlay.backdropElement;
    const classes = ['aur-dialog-pane'];
    const {height, maxHeight} = overlay.getConfig();
    if (!height && !maxHeight) {
      classes.push('aur-dialog-auto-height');
    }
    overlay.addPanelClass(classes);
    if (backdrop) {
      renderer.addClass(backdrop, 'aur-dialog-backdrop');
    }

    // The projected dialog can be removed while its Material window stays open.
    inject(DestroyRef).onDestroy(() => {
      overlay.removePanelClass(classes);
      if (backdrop) {
        renderer.removeClass(backdrop, 'aur-dialog-backdrop');
      }
    });
  }
}
