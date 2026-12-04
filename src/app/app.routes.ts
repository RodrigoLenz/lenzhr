import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Collection, ModuleId } from './core/models';
import { destinations } from './core/navigation';
import { WorkspaceService } from './core/workspace.service';

const session: CanActivateFn = () => !!inject(WorkspaceService).currentUser() || inject(Router).createUrlTree(['/login']);
const guest: CanActivateFn = () => !inject(WorkspaceService).currentUser() || inject(Router).createUrlTree(['/']);
const feature: CanActivateFn = route => {
  const workspace = inject(WorkspaceService);
  const router = inject(Router);
  if (!workspace.currentUser()) return router.createUrlTree(['/login']);
  const id = route.data['id'] as ModuleId;
  const recordId = route.paramMap.get('recordId');
  const granted = recordId ? !!workspace.row(id as Collection, recordId, 'update') :
    route.data['create'] ? workspace.permits(id, 'create') : workspace.hasModule(id);
  return granted || router.createUrlTree(['/']);
};

const featureRoutes: Routes = destinations.flatMap(page => {
  const route = {
    path: page.path, data: { id: page.id, page }, title: page.label + ' | LenzHR', canActivate: [feature]
  };
  if (page.pending) return [{ ...route, loadComponent: () => import('./features/records/pending.component').then(module => module.PendingComponent) }];
  const list = { ...route, loadComponent: () => import('./features/records/record-list.component').then(module => module.RecordListComponent) };
  if (page.id === 'punches') return [list];
  const form = { ...route, loadComponent: () => import('./features/records/record-form.component').then(module => module.RecordFormComponent) };
  return [
    { ...form, path: page.path + '/novo', data: { ...route.data, create: true } },
    { ...form, path: page.path + '/:recordId/editar' },
    list
  ];
});

export const routes: Routes = [
  { path: 'login', canActivate: [guest], title: 'Acesso | LenzHR', loadComponent: () => import('./features/access/login.component').then(module => module.LoginComponent) },
  {
    path: '', canActivate: [session], loadComponent: () => import('./features/access/shell.component').then(module => module.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', title: 'Início | LenzHR', loadComponent: () => import('./features/home/home.component').then(module => module.HomeComponent) },
      ...featureRoutes,
      { path: '**', redirectTo: '' }
    ]
  }
];
