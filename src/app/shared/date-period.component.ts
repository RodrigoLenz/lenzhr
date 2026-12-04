import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormValue } from '../core/models';
import { DateInputComponent } from './date-input.component';

@Component({
  selector: 'app-date-period',
  imports: [ReactiveFormsModule, DateInputComponent],
  template: `
    <fieldset class="plain-fieldset">
      <legend class="field-label">Período</legend>
      <div class="dates">
        <div>
          <label class="field-label" [attr.for]="inputId() + '-from'">Data inicial</label>
          <app-date-input [inputId]="inputId() + '-from'" label="Data inicial" [formControl]="from()"/>
        </div>
        <div>
          <label class="field-label" [attr.for]="inputId() + '-to'">Data final</label>
          <app-date-input [inputId]="inputId() + '-to'" label="Data final" [formControl]="to()"/>
        </div>
      </div>
    </fieldset>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .dates { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .55rem; }
    label { font-weight: 400; }
    @media (max-width: 380px) { .dates { grid-template-columns: 1fr; } }
  `
})
export class DatePeriodComponent {
  readonly inputId = input.required<string>();
  readonly from = input.required<FormControl<FormValue>>();
  readonly to = input.required<FormControl<FormValue>>();
}
