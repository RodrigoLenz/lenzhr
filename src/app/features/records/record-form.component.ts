import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormRecord, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { allowed, defaultsFor, permissionLevels, temporaryPassword } from '../../core/access';
import { benefitPeriod, formatDate, tenure } from '../../core/format';
import { Collection, Discount, Field, FormValue, Permission, Permissions, PermissionTarget, Role, Row, Values, required } from '../../core/models';
import { destination, permissionTargets } from '../../core/navigation';
import { recordPages } from '../../core/record-pages';
import { WorkspaceService } from '../../core/workspace.service';
import { DateInputComponent } from '../../shared/date-input.component';
import { DialogComponent } from '../../shared/dialog.component';
import { EmployeePickerComponent } from '../../shared/employee-picker.component';
import { FieldComponent } from '../../shared/field.component';
import { IconComponent } from '../../shared/icon.component';
import { roles } from '../users/users-page';

@Component({
  imports: [RouterLink, ReactiveFormsModule, DateInputComponent, DialogComponent, EmployeePickerComponent, FieldComponent, IconComponent],
  templateUrl: './record-form.component.html'
})
export class RecordFormComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly workspace = inject(WorkspaceService);
  readonly page = recordPages[this.route.snapshot.data['id'] as Collection];
  readonly destination = destination(this.page.id);
  readonly id = this.route.snapshot.paramMap.get('recordId') ?? '';
  readonly existing = this.workspace.row(this.page.id, this.id, 'update');
  readonly initial = this.initialValues();
  readonly form = new FormRecord<FormControl<FormValue>>(
    Object.fromEntries(this.page.fields.map(field => [field.key, new FormControl<FormValue>(this.initial[field.key] ?? (field.type === 'toggle' ? false : ''))])));
  readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  readonly role = computed(() => (this.values()['role'] as Role | undefined) ?? 'Gestor');
  readonly fields = computed(() => this.page.fields.filter(field => !field.when || field.when(this.values() as Values, !!this.existing)));
  readonly selectedEmployee = computed(() => this.workspace.employee(this.values()['employeeId']));
  readonly pick = signal('');
  readonly addCatalogField = signal<Field | undefined>(undefined);
  readonly newCatalog = new FormControl('', { nonNullable: true });
  readonly catalogError = signal('');
  readonly error = signal('');
  readonly sectors = signal<string[]>([...(this.existing?.sectors ?? [])]);
  readonly permissions = signal<Permissions>(this.existing?.permissions ?? defaultsFor(this.role()));
  readonly targets = permissionTargets;
  readonly levels = permissionLevels;
  readonly allowed = allowed;
  readonly required = required;
  readonly formatDate = formatDate;
  readonly tenure = tenure;
  readonly period = computed(() => benefitPeriod(this.values() as Values));
  readonly discounts = signal<Discount[]>([...(this.existing?.discounts ?? [])]);
  readonly discountDate = new FormControl('', { nonNullable: true });
  readonly discountReason = new FormControl('', { nonNullable: true });
  readonly discountError = signal('');
  readonly welcome = signal<Row | undefined>(undefined);
  readonly resetPassword = signal(false);
  readonly title = this.existing ? 'Editar ' + this.page.singular : this.page.add;
  readonly returning = ['/' + this.destination.path];

  constructor() {
    if (this.page.id === 'benefits') {
      for (const key of ['reference', 'schedule', 'cycle', 'modality']) {
        this.control(key).valueChanges.subscribe(() => {
          if (key === 'modality' && this.control('modality').value === 'Mensal') this.control('cycle').setValue(1, { emitEvent: false });
          this.control('workdays').setValue(benefitPeriod(this.form.getRawValue())?.workdays ?? null);
        });
      }
    }
    if (this.page.id === 'users') {
      this.control('role').valueChanges.subscribe(role => this.permissions.set(defaultsFor(role as Role)));
    }
  }

  private initialValues(): Values {
    if (this.existing) return { ...this.existing.values };
    const values = this.page.defaults?.() ?? {};
    if (this.page.id === 'benefits') values['workdays'] = benefitPeriod(values)?.workdays ?? 0;
    if (this.page.id === 'vacancies' && this.workspace.role() === 'Gestor') values['manager'] = this.workspace.currentUser()?.id ?? '';
    if (this.page.id === 'users') {
      values['role'] = this.workspace.permits('users', 'create', undefined, 'Gestor') ? 'Gestor' :
        (roles.find(role => this.workspace.permits('users', 'create', undefined, role)) ?? 'Gestor');
      values['password'] = temporaryPassword();
    }
    return values;
  }

  control(key: string): FormControl<FormValue> {
    return this.form.controls[key];
  }

  choices(field: Field): { value: string; label: string }[] {
    if (field.type === 'manager') {
      const choices = this.workspace.managers();
      const assigned = this.existing?.values['manager'];
      if (typeof assigned === 'string' && assigned && !choices.some(choice => choice.value === assigned)) {
        choices.push({ value: assigned, label: this.workspace.managerName(assigned) });
      }
      return choices;
    }
    let choices = field.catalog ? this.workspace.catalog(field.catalog) : field.options ?? [];
    if (field.key === 'sector' && this.workspace.role() === 'Gestor') {
      choices = choices.filter(sector => this.workspace.currentUser()?.sectors?.includes(sector));
    }
    if (field.key === 'role') {
      choices = roles.filter(role => role === this.existing?.values['role'] || this.workspace.permits('users', 'create', undefined, role));
    }
    return choices.map(value => ({ value, label: value }));
  }

  regenerate(): void {
    this.control('password').setValue(temporaryPassword());
  }

  selectEmployee(row: Row): void {
    this.control(this.pick()).setValue(row.id);
    this.pick.set('');
  }

  beginCatalog(field: Field): void {
    this.newCatalog.reset();
    this.catalogError.set('');
    this.addCatalogField.set(field);
  }

  saveCatalog(field: Field): void {
    if (!field.catalog) return;
    try {
      const value = this.workspace.addCatalog(field.catalog, this.newCatalog.value, this.page.id, this.existing);
      this.control(field.key).setValue(value);
      this.addCatalogField.set(undefined);
    } catch (error) {
      this.catalogError.set((error as Error).message);
    }
  }

  toggleSector(sector: string, checked: boolean): void {
    this.sectors.update(items => checked ? [...items, sector] : items.filter(item => item !== sector));
  }

  hasPermission(target: PermissionTarget, level: Permission): boolean {
    return (this.permissions()[target] ?? allowed(this.role(), target)).includes(level);
  }

  togglePermission(target: PermissionTarget, level: Permission, checked: boolean): void {
    this.permissions.update(permissions => {
      const levels = permissions[target] ?? allowed(this.role(), target);
      return { ...permissions, [target]: checked ? [...new Set([...levels, level])] : levels.filter(item => item !== level) };
    });
  }

  addDiscount(): void {
    const date = this.discountDate.value;
    const reason = this.discountReason.value.trim();
    const period = this.period();
    if (!period || !date || date < period.start || date > period.end || !reason ||
      this.discounts().some(discount => discount.date === date)) {
      this.discountError.set('Informe um motivo e uma data ainda não incluída dentro do período.');
      return;
    }
    this.discounts.update(discounts => [...discounts, { date, reason }].sort((a, b) => a.date.localeCompare(b.date)));
    this.discountDate.reset();
    this.discountReason.reset();
    this.discountError.set('');
  }

  removeDiscount(date: string): void {
    this.discounts.update(discounts => discounts.filter(discount => discount.date !== date));
  }

  save(): void {
    if (this.welcome()) return;
    this.error.set('');
    if (this.page.id === 'benefits' && (this.discountDate.value || this.discountReason.value.trim())) {
      this.error.set('Inclua ou limpe o desconto que está sendo preenchido.');
      return;
    }
    try {
      const rows = this.workspace.save(this.page.id, {
        id: this.id, values: this.form.getRawValue(), discounts: this.discounts(),
        sectors: this.sectors(), permissions: this.permissions()
      }, { resetPassword: this.resetPassword() });
      if (this.page.id === 'users' && ((!this.existing && rows[0].values['email']) || this.resetPassword())) this.welcome.set(rows[0]);
      else this.finish();
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }

  finish(): void {
    void this.router.navigate(this.returning);
  }
}
