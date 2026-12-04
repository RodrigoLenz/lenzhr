import { Component, computed, effect, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { initials } from '../../core/format';
import { menu } from '../../core/navigation';
import { WorkspaceService } from '../../core/workspace.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet, IconComponent],
  templateUrl: './shell.component.html'
})
export class ShellComponent {
  readonly workspace = inject(WorkspaceService);
  readonly router = inject(Router);
  readonly openMenu = signal('');
  readonly mobile = signal(false);
  readonly initials = initials;
  readonly navigation = computed(() => menu.map(group => ({
    ...group, entries: group.entries.filter(entry => this.workspace.hasModule(entry.id))
  })).filter(group => group.entries.length));

  constructor() {
    effect(() => {
      if (!this.workspace.currentUser()) void this.router.navigate(['/login']);
    });
    effect(cleanup => {
      if (!this.workspace.feedback()) return;
      const timeout = setTimeout(() => this.workspace.feedback.set(''), 4500);
      cleanup(() => clearTimeout(timeout));
    });
  }

  toggle(label: string, event: Event): void {
    event.stopPropagation();
    this.openMenu.update(current => current === label ? '' : label);
  }

  closeNavigation(): void {
    this.openMenu.set('');
    this.mobile.set(false);
  }

  @HostListener('document:click')
  closeMenu(): void {
    this.openMenu.set('');
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void {
    this.closeNavigation();
  }

  signOut(): void {
    this.workspace.signOut();
    void this.router.navigate(['/login']);
  }
}
