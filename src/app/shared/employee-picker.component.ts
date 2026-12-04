import { Component, computed, inject, output, signal } from '@angular/core';
import { normalize } from '../core/format';
import { Row } from '../core/models';
import { WorkspaceService } from '../core/workspace.service';
import { DialogComponent } from './dialog.component';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-employee-picker',
  imports: [DialogComponent, IconComponent],
  template: `
    <app-dialog title="Buscar funcionário" (closed)="closed.emit()">
      <label class="field-label" for="employee-search">Nome ou matrícula</label>
      <input id="employee-search" [value]="term()" (input)="term.set($any($event.target).value)" placeholder="Digite para buscar" autofocus>
      <div class="picker-results">
        @for (employee of results(); track employee.id) {
          <button type="button" class="picker-row" (click)="selected.emit(employee)">
            <span class="tile-icon"><app-icon name="user"/></span>
            <span><strong>{{ employee.values['name'] }}</strong>
              <small>{{ employee.values['registration'] }} · {{ employee.values['sector'] }}</small></span>
            <app-icon name="chevron"/>
          </button>
        } @empty {
          <p class="empty-text">Nenhum funcionário encontrado.</p>
        }
      </div>
    </app-dialog>
  `
})
export class EmployeePickerComponent {
  private readonly workspace = inject(WorkspaceService);
  readonly term = signal('');
  readonly selected = output<Row>();
  readonly closed = output<void>();
  readonly results = computed(() => this.workspace.employees().filter(row =>
    normalize(row.values['name'] + ' ' + row.values['registration']).includes(normalize(this.term())))
    .sort((a, b) => String(a.values['name']).localeCompare(String(b.values['name']), 'pt-BR')));
}
