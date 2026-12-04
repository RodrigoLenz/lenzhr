import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { WorkspaceService } from '../core/workspace.service';
import { DialogComponent } from './dialog.component';
import { IconComponent } from './icon.component';
import { downloadTemplate, ImportKind, importTemplates, readTemplate } from './spreadsheet';

@Component({
  selector: 'app-import-dialog',
  imports: [DialogComponent, IconComponent, ReactiveFormsModule],
  template: `
    <app-dialog title="Importar planilha" (closed)="close()">
      <p>Baixe o modelo, substitua a linha de exemplo e envie o arquivo em CSV. Use datas no formato AAAA-MM-DD.</p>
      @if (collection() === 'interns' && allowAttendance()) {
        <label class="field-label" for="import-kind">Dados a importar</label>
        <select id="import-kind" [value]="attendance() ? 'attendance' : 'interns'" (change)="attendance.set($any($event.target).value === 'attendance'); file.set(undefined); error.set('')">
          <option value="interns">Cadastro de estagiários</option><option value="attendance">Registros de frequência</option>
        </select>
      }
      <button type="button" class="button secondary import-download" (click)="download(kind())">
        <app-icon name="download"/> Baixar modelo de {{ template().title.toLowerCase() }}
      </button>
      @if (kind() !== 'attendance') {
        <label class="field-label" for="import-mode">Modo de importação</label>
        <select id="import-mode" [formControl]="mode">
          @if (allowCreate() && allowUpdate()) { <option value="both">Inserir e atualizar</option> }
          @if (allowCreate()) { <option value="create">Somente inserir</option> }
          @if (allowUpdate()) { <option value="update">Somente atualizar</option> }
        </select>
      } @else {
        <p class="muted">Separe os horários por espaço. A importação atualiza registros da mesma data para o mesmo CPF.</p>
      }
      <label class="field-label import-file" for="import-file">Arquivo CSV</label>
      @if (kind(); as fileKind) {
        @for (key of [fileKind]; track key) {
          <input id="import-file" type="file" accept=".csv,text/csv" (change)="file.set($any($event.target).files[0])">
        }
      }
      @if (error()) { <p class="error-box" role="alert">{{ error() }}</p> }
      <div class="dialog-actions">
        <button type="button" class="button secondary" (click)="close()">Cancelar</button>
        <button type="button" class="button primary" [disabled]="!file() || busy()" (click)="run()">{{ busy() ? 'Importando…' : 'Importar registros' }}</button>
      </div>
    </app-dialog>
  `
})
export class ImportDialogComponent {
  readonly collection = input.required<'employees' | 'interns' | 'benefits'>();
  readonly closed = output<void>();
  readonly workspace = inject(WorkspaceService);
  readonly mode = new FormControl<'create' | 'update' | 'both'>('both', { nonNullable: true });
  readonly attendance = signal(false);
  readonly kind = computed<ImportKind>(() => this.attendance() ? 'attendance' : this.collection());
  readonly template = computed(() => importTemplates[this.kind()]);
  readonly allowCreate = computed(() => this.workspace.permits(this.collection(), 'create'));
  readonly allowUpdate = computed(() => this.workspace.permits(this.collection(), 'update'));
  readonly allowAttendance = computed(() => this.collection() === 'interns' && this.allowUpdate());
  readonly file = signal<File | undefined>(undefined);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly download = downloadTemplate;

  ngOnInit(): void {
    if (!this.allowCreate()) this.mode.setValue('update');
    else if (!this.allowUpdate()) this.mode.setValue('create');
  }

  close(): void {
    if (!this.busy()) this.closed.emit();
  }

  async run(): Promise<void> {
    const file = this.file();
    if (!file || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const kind = this.kind();
      let content = await file.text();
      if (content.includes('\uFFFD')) content = new TextDecoder('windows-1252').decode(await file.arrayBuffer());
      const values = readTemplate(kind, content);
      const count = kind === 'attendance' ? this.workspace.importAttendance(values) :
        this.workspace.importRows(kind, values, this.mode.value);
      this.workspace.feedback.set(count ? count + (count === 1 ? ' registro importado.' : ' registros importados.') :
        'Nenhum registro corresponde ao modo de importação.');
      this.closed.emit();
    } catch (error) {
      this.error.set((error as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
