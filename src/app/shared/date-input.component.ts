import { Component, computed, ElementRef, forwardRef, input, output, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { dateKey, formatDate } from '../core/format';
import { IconComponent } from './icon.component';

const months = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat('pt-BR', {
  month: 'long', timeZone: 'UTC'
}).format(new Date(Date.UTC(2024, index, 1))));
const monthKey = (year: number, month: number) => `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;

@Component({
  selector: 'app-date-input',
  imports: [IconComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateInputComponent), multi: true }],
  templateUrl: './date-input.component.html',
  styleUrl: './date-input.component.scss',
  host: { '(window:resize)': 'position()', '(document:scroll)': 'position()' }
})
export class DateInputComponent implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly mode = input<'date' | 'month'>('date');
  readonly mandatory = input(false);
  readonly min = input('');
  readonly max = input('');
  readonly available = input<readonly string[]>();
  readonly selected = output<string>();
  readonly value = signal('');
  readonly disabled = signal(false);
  readonly open = signal(false);
  readonly displayed = computed(() => this.value() ? formatDate(this.value()) : (this.mode() === 'month' ? 'Selecione o mês' : 'DD/MM/AAAA'));
  readonly months = months;
  readonly weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  readonly today = dateKey();
  readonly date = formatDate;
  readonly year = signal(Number(this.today.slice(0, 4)));
  readonly month = signal(1);
  readonly monthTitle = computed(() => `${this.months[this.month() - 1]} de ${this.year()}`);
  readonly cells = computed(() => {
    const prefix = monthKey(this.year(), this.month());
    const first = new Date(`${prefix}-01T12:00:00Z`);
    const offset = first.getUTCDay();
    first.setUTCMonth(first.getUTCMonth() + 1, 0);
    return Array.from({ length: offset + first.getUTCDate() }, (_, index) => {
      const day = index - offset + 1;
      return day > 0 ? { day, key: `${prefix}-${String(day).padStart(2, '0')}` } : null;
    });
  });
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly calendar = viewChild.required<ElementRef<HTMLElement>>('calendar');
  private change: (value: string) => void = () => {};
  private touch: () => void = () => {};

  writeValue(value: string | null): void { this.value.set(value ?? ''); }
  registerOnChange(change: (value: string) => void): void { this.change = change; }
  registerOnTouched(touch: () => void): void { this.touch = touch; }
  setDisabledState(disabled: boolean): void { this.disabled.set(disabled); }
  onBlur(): void { this.touch(); }

  prepare(): void {
    if (this.calendar().nativeElement.matches(':popover-open')) return;
    const initial = this.value() || this.available()?.[0] || dateKey();
    const bounded = this.min() && initial < this.min() ? this.min() : this.max() && initial > this.max() ? this.max() : initial;
    const [year, month] = bounded.split('-').map(Number);
    this.year.set(year);
    this.month.set(month);
  }

  visibilityChanged(): void {
    const calendar = this.calendar().nativeElement;
    const open = calendar.matches(':popover-open');
    this.open.set(open);
    if (!open) return;
    this.position();
    const focus = calendar.querySelector<HTMLElement>('[aria-pressed="true"]:not(:disabled), [data-current="true"]') ??
      calendar.querySelector<HTMLElement>('select, input');
    focus?.focus();
  }

  position(): void {
    if (!this.open()) return;
    const calendar = this.calendar().nativeElement;
    const anchor = this.trigger().nativeElement.getBoundingClientRect();
    const left = Math.max(8, Math.min(anchor.left, window.innerWidth - calendar.offsetWidth - 8));
    const below = window.innerHeight - anchor.bottom - 6;
    const above = anchor.top - 6;
    const top = below >= calendar.offsetHeight || below >= above ? anchor.bottom + 6 : anchor.top - calendar.offsetHeight - 6;
    calendar.style.left = `${left}px`;
    calendar.style.top = `${Math.max(8, Math.min(top, window.innerHeight - calendar.offsetHeight - 8))}px`;
  }

  moveMonth(step: number): void {
    const month = this.month() + step;
    if (month === 0 || month === 13) this.year.update(year => year + step);
    this.month.set(month === 0 ? 12 : month === 13 ? 1 : month);
  }

  setYear(control: HTMLInputElement): void {
    const year = control.valueAsNumber;
    if (Number.isInteger(year) && year >= 1 && year <= 9999) this.year.set(year);
    else control.value = String(this.year());
  }

  keyForMonth(index: number): string { return monthKey(this.year(), index + 1); }

  isAvailable(key: string): boolean {
    const dates = this.available();
    return (!dates || dates.includes(key)) && (!this.min() || key >= this.min()) && (!this.max() || key <= this.max());
  }

  choose(key: string): void {
    const calendar = this.calendar().nativeElement;
    if (calendar.matches(':popover-open')) calendar.hidePopover();
    this.trigger().nativeElement.focus();
    if (key === this.value()) return;
    this.value.set(key);
    this.change(key);
    this.touch();
    this.selected.emit(key);
  }

}
