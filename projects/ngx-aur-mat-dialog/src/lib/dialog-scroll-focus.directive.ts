import {InteractivityChecker} from '@angular/cdk/a11y';
import {afterNextRender, DestroyRef, Directive, ElementRef, inject} from '@angular/core';

// WebKit needs an explicit Tab stop to scroll a region containing only text.
@Directive({selector: '[aurDialogScrollFocus]'})
export class DialogScrollFocusDirective {
  private readonly root: HTMLElement = inject(ElementRef).nativeElement;
  private readonly checker = inject(InteractivityChecker);
  private readonly managed = new Set<HTMLElement>();

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const resize = new ResizeObserver(() => this.update());
      const observeContent = () => {
        resize.disconnect();
        for (const region of this.regions()) {
          resize.observe(region);
          // Projected content can grow without resizing its scrollport.
          for (const child of region.children) resize.observe(child);
        }
      };
      observeContent();

      const changes = new MutationObserver(records => {
        if (records.some(record => record.type === 'childList')) observeContent();
        this.update();
      });
      changes.observe(this.root, {
        subtree: true, childList: true, characterData: true,
        attributeFilter: ['tabindex', 'disabled', 'hidden', 'inert', 'href', 'contenteditable', 'class', 'style']
      });
      destroy.onDestroy(() => {
        changes.disconnect();
        resize.disconnect();
        for (const region of this.managed) this.release(region);
      });
    });
  }

  private regions() {
    // Limit nested handling to the two Stepper layouts styled by the library.
    return [this.root, ...this.root.querySelectorAll<HTMLElement>(
      '.mat-horizontal-content-container, .aur-dialog-stepper-content'
    )];
  }

  private update() {
    const regions = this.regions();
    for (const region of this.managed) {
      if (!regions.includes(region)) this.release(region);
    }
    for (const region of regions.reverse()) {
      if (region.hasAttribute('tabindex') && !this.managed.has(region)) continue;
      const overflow = region.scrollHeight > region.clientHeight || region.scrollWidth > region.clientWidth;
      if (overflow && this.checker.isVisible(region) && getComputedStyle(region).overflowY === 'auto' &&
          !this.hasTabStop(region)) {
        if (!region.hasAttribute('tabindex')) {
          region.tabIndex = 0;
          this.managed.add(region);
        }
      } else {
        this.release(region);
      }
    }
  }

  private release(region: HTMLElement) {
    if (this.managed.delete(region) && region.tabIndex === 0) region.removeAttribute('tabindex');
  }

  private hasTabStop(region: HTMLElement) {
    const controls = region.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable], [controls]'
    );
    for (const control of controls) {
      if (!control.closest('[inert]') && !control.matches(':disabled') &&
          this.checker.isTabbable(control) && this.checker.isVisible(control)) {
        return true;
      }
    }
    return false;
  }
}
