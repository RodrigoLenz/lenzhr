import { Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Field, FormValue } from '../core/models';
import { DateInputComponent } from './date-input.component';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-field',
  imports: [ReactiveFormsModule, DateInputComponent, IconComponent],
  templateUrl: './field.component.html'
})
export class FieldComponent {
  readonly field = input.required<Field>();
  readonly control = input.required<FormControl<FormValue>>();
  readonly mandatory = input(false);
  readonly choices = input<readonly { value: string; label: string }[]>([]);
  readonly availableDates = input<readonly string[]>();
  readonly emptyOption = input('Selecione');
  readonly selection = input('');
  readonly canAdd = input(false);
  readonly pick = output<void>();
  readonly add = output<void>();
  readonly regenerate = output<void>();

  digits(event: Event): void {
    const input = event.target as HTMLInputElement;
    const clean = input.value.replace(/\D/g, '');
    if (input.value !== clean) input.value = clean;
    this.control().setValue(clean);
    this.control().markAsDirty();
  }
}
