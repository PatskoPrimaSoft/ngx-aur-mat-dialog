import {DialogRef} from '@angular/cdk/dialog';
import {Component, inject, signal} from '@angular/core';
import {fakeAsync, flush, TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DEFAULT_OPTIONS, MatDialog, MatDialogConfig, MatDialogModule} from '@angular/material/dialog';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {AurDialogModule} from './aur-dialog.module';

@Component({
  imports: [AurDialogModule],
  template: `
    @if (visible()) {
      <aur-dialog title="Sample" [showSpinner]="true">
        <p aurDialogContent>Content</p>
        <button aurDialogActions>Action</button>
      </aur-dialog>
    }
  `
})
class Sample {
  readonly overlay = inject(DialogRef).overlayRef;
  readonly visible = signal(true);
}

@Component({
  imports: [MatDialogModule],
  template: '<h2 mat-dialog-title>Plain Material</h2><button mat-dialog-close>Close</button>'
})
class Plain {
  readonly overlay = inject(DialogRef).overlayRef;
}

@Component({
  imports: [AurDialogModule],
  template: `
    <aur-dialog closeAriaLabel="Закрыть" loadingAriaLabel="Загрузка" [showSpinner]="true">
      <span aurDialogTitle>Заголовок</span>
    </aur-dialog>
  `
})
class EmptyDialog {
  readonly overlay = inject(DialogRef).overlayRef;
}

describe('AurDialogComponent', () => {
  let dialog: MatDialog;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AurDialogModule],
      providers: [provideNoopAnimations()]
    });
    dialog = TestBed.inject(MatDialog);
  });

  afterEach(() => {
    dialog.closeAll();
    document.body.removeAttribute('data-ds-theme');
  });

  it('marks only its own pane and backdrop and retains custom classes', () => {
    const plain = dialog.open(Plain).componentInstance.overlay;
    const {overlay} = dialog.open(Sample, {
      panelClass: ['custom-panel'], backdropClass: 'custom-backdrop'
    }).componentInstance;
    TestBed.tick();
    expect(overlay.overlayElement.classList).toContain('aur-dialog-pane');
    expect(overlay.overlayElement.classList).toContain('custom-panel');
    expect(overlay.backdropElement!.classList).toContain('aur-dialog-backdrop');
    expect(overlay.backdropElement!.classList).toContain('custom-backdrop');
    expect(plain.overlayElement.classList).not.toContain('aur-dialog-pane');
    expect(plain.backdropElement!.classList).not.toContain('aur-dialog-backdrop');
  });

  it('supports no backdrop and removes markers if the content is destroyed first', () => {
    const sample = dialog.open(Sample, {hasBackdrop: false}).componentInstance;
    TestBed.tick();
    expect(sample.overlay.backdropElement).toBeNull();
    expect(sample.overlay.overlayElement.classList).toContain('aur-dialog-pane');
    sample.visible.set(false);
    TestBed.tick();
    expect(sample.overlay.overlayElement.classList).not.toContain('aur-dialog-pane');
  });

  it('names the built-in controls without changing the close button tab order', () => {
    const pane = dialog.open(Sample).componentInstance.overlay.overlayElement;
    TestBed.tick();
    const close = pane.querySelector<HTMLButtonElement>('.close-button')!;
    expect(close.getAttribute('aria-label')).toBe('Close dialog');
    expect(close.tabIndex).toBe(-1);
    expect(pane.querySelector('[role="status"]')!.getAttribute('aria-label')).toBe('Loading');
  });

  it('supports localized controls, a projected title and empty content', () => {
    document.body.setAttribute('data-ds-theme', 'DEFAULT');
    const pane = dialog.open(EmptyDialog).componentInstance.overlay.overlayElement;
    pane.style.setProperty('--ds-pad-lg', '20px');
    TestBed.tick();
    expect(pane.querySelector('[role="dialog"]')).toBeTruthy();
    expect(pane.querySelector('.title-text')!.textContent!.trim()).toBe('Заголовок');
    expect(pane.querySelector('.close-button')!.getAttribute('aria-label')).toBe('Закрыть');
    expect(pane.querySelector('[role="status"]')!.getAttribute('aria-label')).toBe('Загрузка');
    expect(getComputedStyle(pane.querySelector('mat-dialog-content')!).padding).toBe('0px');
  });

  describe('scrollable content', () => {
    function render() {
      TestBed.tick();
      // Wait for layout and ResizeObserver delivery.
      return new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }

    it('keeps the title and actions visible and only makes overflowing text tabbable', async () => {
      const pane = dialog.open(Sample).componentInstance.overlay.overlayElement;
      await render();
      const host = pane.querySelector('aur-dialog')!;
      const region = pane.querySelector<HTMLElement>('.scrollable-content')!;
      const text = region.querySelector('p')!;
      const shortHeight = host.clientHeight;
      expect(region.hasAttribute('tabindex')).toBeFalse();

      text.style.height = '200vh';
      await render();
      expect(host.clientHeight).toBeGreaterThan(shortHeight);
      expect(host.clientHeight).toBeLessThanOrEqual(window.innerHeight);
      expect(pane.querySelector('.title')!.getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
      expect(pane.querySelector('mat-dialog-actions')!.getBoundingClientRect().bottom)
        .toBeLessThanOrEqual(window.innerHeight);
      expect(region.scrollHeight).toBeGreaterThan(region.clientHeight);
      expect(region.tabIndex).toBe(0);

      const limit = host.clientHeight;
      document.body.setAttribute('data-ds-theme', 'test');
      await render();
      expect(host.clientHeight).toBe(limit);
      expect(region.scrollHeight).toBeGreaterThan(region.clientHeight);
      expect(region.tabIndex).toBe(0);

      text.style.height = '';
      await render();
      expect(region.hasAttribute('tabindex')).toBeFalse();
    });

    it('keeps an explicit height and focuses only the overflowing Stepper region', async () => {
      const pane = dialog.open(Sample, {height: '320px'}).componentInstance.overlay.overlayElement;
      await render();
      const region = pane.querySelector<HTMLElement>('.scrollable-content')!;
      const nested = region.appendChild(document.createElement('div'));
      nested.className = 'aur-dialog-stepper-content';
      nested.style.cssText = 'height: 60px; overflow: auto';
      nested.appendChild(document.createElement('p')).style.height = '500px';
      await render();
      expect(pane.querySelector('aur-dialog')!.clientHeight).toBe(320);
      expect(region.hasAttribute('tabindex')).toBeFalse();
      expect(nested.tabIndex).toBe(0);
      nested.tabIndex = -1;
      nested.style.height = 'auto';
      await render();
      expect(nested.getAttribute('tabindex')).toBe('-1');
      expect(region.tabIndex).toBe(0);
    });

    it('honors a Material maxHeight and skips redundant Tab stops for enabled controls', async () => {
      const pane = dialog.open(Sample, {maxHeight: '300px'}).componentInstance.overlay.overlayElement;
      await render();
      const region = pane.querySelector<HTMLElement>('.scrollable-content')!;
      region.querySelector('p')!.style.height = '900px';
      const button = region.appendChild(document.createElement('button'));
      await render();
      expect(pane.querySelector('aur-dialog')!.clientHeight).toBeLessThanOrEqual(300);
      expect(region.scrollHeight).toBeGreaterThan(region.clientHeight);
      expect(region.hasAttribute('tabindex')).toBeFalse();

      button.disabled = true;
      await render();
      expect(region.tabIndex).toBe(0);
      button.disabled = false;
      await render();
      expect(region.hasAttribute('tabindex')).toBeFalse();
    });
  });

  describe('keyboard and focus', () => {
    let opener: HTMLButtonElement;

    beforeEach(() => {
      opener = document.body.appendChild(document.createElement('button'));
      opener.focus();
    });

    afterEach(() => opener.remove());

    function renderDialog() {
      TestBed.tick();
      flush();
      TestBed.tick();
    }

    it('retains the Material defaults other than initial focus', () => {
      expect(TestBed.inject(MAT_DIALOG_DEFAULT_OPTIONS)).toEqual({
        ...new MatDialogConfig(), autoFocus: false
      });
    });

    it('labels the dialog, focuses its container and returns focus on Escape', fakeAsync(() => {
      const pane = dialog.open(Sample).componentInstance.overlay.overlayElement;
      renderDialog();
      const container = pane.querySelector<HTMLElement>('[role="dialog"]')!;
      expect(document.getElementById(container.getAttribute('aria-labelledby')!)?.textContent?.trim())
        .toBe('Sample');
      expect(document.activeElement).toBe(container);
      container.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', keyCode: 27, bubbles: true}));
      flush();
      expect(dialog.openDialogs.length).toBe(0);
      expect(document.activeElement).toBe(opener);
    }));

    it('returns focus when the built-in close button is activated', fakeAsync(() => {
      const pane = dialog.open(Sample).componentInstance.overlay.overlayElement;
      renderDialog();
      const close = pane.querySelector<HTMLButtonElement>('.close-button')!;
      close.focus();
      close.click();
      flush();
      expect(dialog.openDialogs.length).toBe(0);
      expect(document.activeElement).toBe(opener);
    }));

    it('respects per-dialog focus and label overrides', fakeAsync(() => {
      const ref = dialog.open(Sample, {
        autoFocus: 'first-tabbable', restoreFocus: false, ariaLabel: 'Custom', role: 'alertdialog'
      });
      renderDialog();
      const pane = ref.componentInstance.overlay.overlayElement;
      expect(pane.querySelector('[role="alertdialog"]')?.getAttribute('aria-label')).toBe('Custom');
      expect(document.activeElement).toBe(pane.querySelector('[aurDialogActions]'));
      ref.close();
      flush();
      expect(document.activeElement).not.toBe(opener);
    }));

    it('preserves the role and restores focus for plain Material dialogs too', fakeAsync(() => {
      const pane = dialog.open(Plain).componentInstance.overlay.overlayElement;
      renderDialog();
      expect(document.activeElement).toBe(pane.querySelector('[role="dialog"]'));
      pane.querySelector('button')!.click();
      flush();
      expect(document.activeElement).toBe(opener);
    }));
  });

  it('activates only on body and updates an open dialog via CSS', () => {
    const {overlay} = dialog.open(Sample).componentInstance;
    TestBed.tick();
    const pane = overlay.overlayElement;
    const actions = pane.querySelector('mat-dialog-actions')!;
    const gap = () => getComputedStyle(actions).gap;
    pane.style.setProperty('--ds-gap-sm', '11px');
    pane.setAttribute('data-ds-theme', 'local');
    expect(gap()).toBe('8px');
    document.body.setAttribute('data-ds-theme', 'any-brand');
    expect(gap()).toBe('11px');
    pane.style.setProperty('--ds-gap-sm', '7px');
    expect(gap()).toBe('7px');
    document.body.removeAttribute('data-ds-theme');
    expect(gap()).toBe('8px');
  });
});
