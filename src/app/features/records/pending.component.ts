import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Destination } from '../../core/navigation';
import { IconComponent } from '../../shared/icon.component';

@Component({
  imports: [RouterLink, IconComponent],
  template: `
    <div class="breadcrumb"><a routerLink="/">Início</a><app-icon name="right"/><span aria-current="page">{{ page.label }}</span></div>
    <header class="record-heading"><div class="record-heading-copy">
      <span class="heading-icon"><app-icon [name]="page.icon"/></span><h1>{{ page.label }}</h1>
    </div></header>
    <section class="panel empty-state">
      <span class="tile-icon lilac"><app-icon name="settings"/></span>
      <h2>Funcionalidade em desenvolvimento</h2>
    </section>
  `
})
export class PendingComponent {
  readonly page = inject(ActivatedRoute).snapshot.data['page'] as Destination;
}
