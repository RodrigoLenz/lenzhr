import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { attendanceHours, dateKey, formatDate } from '../../core/format';
import { Attendance, Row } from '../../core/models';
import { WorkspaceService } from '../../core/workspace.service';
import { DateInputComponent } from '../../shared/date-input.component';
import { DatePeriodComponent } from '../../shared/date-period.component';
import { DialogComponent } from '../../shared/dialog.component';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-attendance',
  imports: [ReactiveFormsModule, DateInputComponent, DatePeriodComponent, DialogComponent, IconComponent],
  templateUrl: './attendance.component.html'
})
export class AttendanceComponent {
  readonly intern = input.required<Row>();
  readonly back = output<void>();
  readonly workspace = inject(WorkspaceService);
  readonly days = computed(() => this.workspace.attendance(this.intern().id));
  readonly filter = new FormGroup({
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true })
  });
  readonly applied = signal({ from: '', to: '' });
  readonly filteredDays = computed(() => {
    const { from, to } = this.applied();
    return this.workspace.attendance(this.intern().id, from, to);
  });
  readonly filterError = signal('');
  readonly canEdit = computed(() => this.workspace.permits('interns', 'update', this.intern()));
  readonly date = formatDate;
  readonly hours = attendanceHours;
  readonly editor = signal(false);
  readonly saved = signal<Attendance | undefined>(undefined);
  readonly error = signal('');
  readonly punches = signal<string[]>([]);
  readonly today = dateKey();
  readonly form = new FormGroup({
    date: new FormControl(dateKey(), { nonNullable: true }),
    status: new FormControl<Attendance['status']>('Presente', { nonNullable: true }),
    time: new FormControl('', { nonNullable: true }),
    reason: new FormControl('', { nonNullable: true })
  });

  search(): void {
    const { from, to } = this.filter.getRawValue();
    if (from && to && to < from) {
      this.filterError.set('A data final deve ser igual ou posterior à data inicial.');
      return;
    }
    this.filterError.set('');
    this.applied.set({ from, to });
  }

  clear(): void {
    this.filter.reset();
    this.search();
  }

  edit(day?: Attendance): void {
    this.error.set('');
    this.saved.set(day);
    this.form.setValue({ date: day?.date ?? this.today, status: day?.status ?? 'Presente', time: '', reason: day?.reason ?? '' });
    this.punches.set([...(day?.punches ?? [])]);
    this.editor.set(true);
  }

  selectDate(): void {
    this.error.set('');
    const day = this.days().find(entry => entry.date === this.form.controls.date.value);
    this.saved.set(day);
    this.form.patchValue({ status: day?.status ?? 'Presente', time: '', reason: day?.reason ?? '' });
    this.punches.set([...(day?.punches ?? [])]);
  }

  addTime(): void {
    const time = this.form.controls.time.value;
    if (!time || this.punches().includes(time)) {
      this.error.set('Informe um horário ainda não registrado.');
      return;
    }
    this.punches.update(current => [...current, time].sort());
    this.form.controls.time.setValue('');
    this.error.set('');
  }

  removeTime(time: string): void {
    this.punches.update(current => current.filter(entry => entry !== time));
  }

  save(): void {
    const data = this.form.getRawValue();
    const name = this.workspace.currentUser()?.values['name'];
    try {
      this.workspace.saveAttendance({
        internId: this.intern().id, date: data.date, status: data.status, punches: this.punches(),
        origin: (this.saved() ? 'Ajustado por ' : 'Registrado por ') + name, reason: data.status === 'Abonado' ? data.reason : ''
      });
      this.editor.set(false);
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
