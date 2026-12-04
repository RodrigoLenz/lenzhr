import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { fullDate } from '../../core/format';
import { ModuleId } from '../../core/models';
import { destination } from '../../core/navigation';
import { WorkspaceService } from '../../core/workspace.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  imports: [IconComponent, RouterLink],
  templateUrl: './home.component.html'
})
export class HomeComponent {
  readonly workspace = inject(WorkspaceService);
  readonly date = fullDate();
  readonly name = computed(() => String(this.workspace.currentUser()?.values['name'] || '').split(' ')[0]);
  readonly stats = computed(() => [
    { id: 'employees' as const, label: 'Funcionários ativos', count: this.workspace.rows('employees').filter(row => row.values['active']).length, accent: 'blue' },
    { id: 'interns' as const, label: 'Estagiários ativos', count: this.workspace.rows('interns').filter(row => row.values['active']).length, accent: 'lilac' },
    { id: 'absences' as const, label: 'Afastamentos', count: this.workspace.rows('absences').length, accent: 'cyan' },
    { id: 'vacancies' as const, label: 'Vagas em aberto', count: this.workspace.rows('vacancies').filter(row => row.values['status'] === 'Aberto').length, accent: 'peach' }
  ].filter(stat => this.workspace.permits(stat.id, 'read')).map(stat => ({ ...stat, target: destination(stat.id) })));
  readonly shortcuts = computed(() => ([
    { id: 'employees', text: 'Cadastros, cargos e setores', accent: 'blue' },
    { id: 'absences', text: 'Atestados, declarações e licenças', accent: 'lilac' },
    { id: 'benefits', text: 'Recargas, créditos e descontos', accent: 'cyan' },
    { id: 'vacancies', text: 'Abertura e acompanhamento', accent: 'peach' }
  ] satisfies { id: ModuleId; text: string; accent: string }[]).filter(shortcut => this.workspace.hasModule(shortcut.id))
    .map(shortcut => ({ ...shortcut, target: destination(shortcut.id) })));
  readonly notifications = computed(() => {
    const items = [];
    if (this.workspace.permits('vacancies', 'read')) {
      const pending = this.workspace.rows('vacancies').filter(row => row.values['status'] === 'Documentação pendente').length;
      if (pending) items.push({
        target: destination('vacancies'), accent: 'peach', icon: 'file', title: 'Documentação pendente',
        text: pending === 1 ? 'Uma vaga aguarda o recebimento de documentos.' : pending + ' vagas aguardam documentos.'
      });
    }
    if (this.workspace.permits('punches', 'read') && !this.workspace.pointIntegration()) {
      items.push({ target: destination('punches'), accent: 'blue', icon: 'link',
        title: 'Integração de ponto', text: 'Sem integração vigente para receber os registros de jornada.' });
    }
    return items;
  });
}
