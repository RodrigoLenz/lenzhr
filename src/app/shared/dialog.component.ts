import { AfterViewInit, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-dialog',
  imports: [IconComponent],
  template: '<dialog #dialog aria-labelledby="dialog-title" (cancel)="dismiss($event)" (click)="backdrop($event)"><div class="dialog-inner"><header class="dialog-header"><h2 id="dialog-title">{{ title() }}</h2><button type="button" class="icon-button" aria-label="Fechar" (click)="closed.emit()"><app-icon name="close"/></button></header><div class="dialog-body"><ng-content /></div></div></dialog>'
})
export class DialogComponent implements AfterViewInit {
  readonly title = input.required<string>();
  readonly closed = output<void>();
  readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  ngAfterViewInit(): void {
    this.dialog().nativeElement.showModal();
  }

  dismiss(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }

  backdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.closed.emit();
  }
}
