import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormRecord, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { benefitPeriod, formatDate, initials, recentBusinessDays, tenure } from '../../core/format';
import { Collection, Field, FormValue, Row, Values } from '../../core/models';
import { destination, menu } from '../../core/navigation';
import { recordPages } from '../../core/record-pages';
import { WorkspaceService } from '../../core/workspace.service';
import { DatePeriodComponent } from '../../shared/date-period.component';
import { DialogComponent } from '../../shared/dialog.component';
import { EmployeePickerComponent } from '../../shared/employee-picker.component';
import { FieldComponent } from '../../shared/field.component';
import { IconComponent } from '../../shared/icon.component';
import { ImportDialogComponent } from '../../shared/import-dialog.component';
import { AttendanceComponent } from '../people/attendance.component';

@Component({
  imports: [ReactiveFormsModule, RouterLink, IconComponent, DatePeriodComponent, FieldComponent, DialogComponent,
    EmployeePickerComponent, ImportDialogComponent, AttendanceComponent],
  templateUrl: './record-list.component.html'
})
export class RecordListComponent {
  private readonly route = inject(ActivatedRoute);
  readonly workspace = inject(WorkspaceService);
  readonly page = recordPages[this.route.snapshot.data['id'] as Collection];
  readonly destination = destination(this.page.id);
  readonly group = menu.find(group => group.entries.some(entry => entry.id === this.page.id))!.label;
  readonly form = new FormRecord<FormControl<FormValue>>(
    Object.fromEntries(this.page.filters.map(field => [field.key, new FormControl<FormValue>('')])));
  readonly punchDates = this.page.id === 'punches' ? recentBusinessDays(3) : undefined;
  readonly submitted = signal<Values>({});
  readonly pageNumber = signal(1);
  readonly pageSize = 8;
  readonly records = computed(() => this.workspace.query(this.page, this.submitted()));
  readonly pages = computed(() => Math.max(1, Math.ceil(this.records().length / this.pageSize)));
  readonly current = computed(() => Math.min(this.pageNumber(), this.pages()));
  readonly visible = computed(() => this.records().slice((this.current() - 1) * this.pageSize, this.current() * this.pageSize));
  readonly first = computed(() => this.records().length ? (this.current() - 1) * this.pageSize + 1 : 0);
  readonly filterError = signal('');
  readonly details = signal<Row | undefined>(undefined);
  readonly deleting = signal<Row | undefined>(undefined);
  readonly pick = signal('');
  readonly modal = signal<'import' | 'integration' | 'closing' | ''>('');
  readonly detailed = signal(false);
  readonly internId = signal('');
  readonly intern = computed(() => this.workspace.row('interns', this.internId()));
  readonly interns = computed(() => this.workspace.query(this.page, this.submitted()));
  readonly importKind = this.page.id === 'employees' || this.page.id === 'interns' || this.page.id === 'benefits' ? this.page.id : undefined;
  readonly canImport = computed(() => !!this.importKind &&
    (this.workspace.permits(this.page.id, 'update') || this.workspace.permits(this.page.id, 'create')));
  readonly initials = initials;
  readonly date = formatDate;
  readonly tenure = tenure;
  readonly period = benefitPeriod;

  control(key: string): FormControl<FormValue> {
    return this.form.controls[key];
  }

  choices(field: Field): { value: string; label: string }[] {
    if (field.type === 'manager') {
      const choices = new Map(this.workspace.managers().map(manager => [manager.value, manager.label]));
      for (const row of this.workspace.rows(this.page.id)) {
        const manager = row.values[field.key];
        if (typeof manager === 'string' && manager && !choices.has(manager)) {
          const label = this.workspace.managerName(manager);
          if (![...choices.values()].includes(label)) choices.set(manager, label);
        }
      }
      return [...choices].map(([value, label]) => ({ value, label }));
    }
    const choices = field.catalog ? this.workspace.catalog(field.catalog) : field.options ?? [];
    return choices.map(value => ({ value, label: value }));
  }

  search(): void {
    const values = this.form.getRawValue();
    if (values['from'] && values['to'] && String(values['from']) > String(values['to'])) {
      this.filterError.set('A data final deve ser igual ou posterior à data inicial.');
      return;
    }
    this.filterError.set('');
    this.submitted.set(values);
    this.pageNumber.set(1);
  }

  clear(): void {
    this.form.reset();
    this.search();
  }

  selectEmployee(row: Row): void {
    this.control(this.pick()).setValue(row.id);
    this.pick.set('');
  }

  detailsFields(row: Row): Field[] {
    return this.page.fields.filter(field => field.key !== 'password' &&
      (!field.when || field.when(row.values, true)));
  }

  changeView(detailed: boolean): void {
    this.detailed.set(detailed);
    this.internId.set('');
  }

  showAttendance(row: Row): void {
    this.detailed.set(true);
    this.internId.set(row.id);
  }

  remove(row: Row): void {
    try {
      this.workspace.remove(this.page, row);
      this.deleting.set(undefined);
    } catch (error) {
      this.workspace.feedback.set((error as Error).message);
    }
  }
}
