import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { dateKey, formatDate } from './core/format';
import { WorkspaceService } from './core/workspace.service';

describe('Navegação do LenzHR', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('redireciona visitantes e exibe o painel após entrar na demonstração', async () => {
    const harness = await RouterTestingHarness.create('/documentos/afastamentos');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/login');
    const element = harness.routeNativeElement!;
    const buttons = () => Array.from(element.querySelectorAll('button'));
    buttons().find(button => button.textContent?.includes('Acessar demonstração'))!.click();
    harness.detectChanges();
    buttons().find(button => button.textContent?.trim() === 'Superusuário')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(router.url).toBe('/');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Helena');
    expect(harness.routeNativeElement?.querySelector('a[href="/documentos/afastamentos"]')).not.toBeNull();
    const page = await harness.navigateByUrl('/documentos/afastamentos');
    expect(page).toBeTruthy();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Afastamentos');
    expect(harness.routeNativeElement?.querySelector('a[href="/documentos/afastamentos/novo"]')).not.toBeNull();
  });

  it('bloqueia as rotas de sistema e de edição para gestores', async () => {
    TestBed.inject(WorkspaceService).signInDemo('usr-3');
    const harness = await RouterTestingHarness.create('/sistema/erros');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/');
    await harness.navigateByUrl('/vagas/vac-1/editar');
    expect(router.url).toBe('/');
    await harness.navigateByUrl('/vagas/novo');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Nova vaga');
  });

  it('seleciona datas com o calendário do formulário e aceita somente dígitos no registro profissional', async () => {
    TestBed.inject(WorkspaceService).signInDemo('usr-1');
    const harness = await RouterTestingHarness.create('/documentos/afastamentos/novo');
    const page = harness.routeNativeElement!;
    const license = page.querySelector<HTMLInputElement>('#field-license')!;
    license.value = 'CRM 007-A';
    license.dispatchEvent(new Event('input', { bubbles: true }));
    expect(license.value).toBe('007');
    expect(page.querySelector('#field-licenseState option[value="SP"]')).not.toBeNull();
    expect(page.querySelector('#field-manager option[value="usr-3"]')?.textContent).toContain('Juliana Melo');

    const date = page.querySelector<HTMLButtonElement>('#field-date')!;
    const calendar = page.querySelector<HTMLElement>('#field-date-calendar')!;
    date.click();
    harness.detectChanges();
    expect(calendar.matches(':popover-open')).toBeTrue();
    const desired = formatDate(dateKey().slice(0, 7) + (dateKey().endsWith('-01') ? '-02' : '-01'));
    calendar.querySelector<HTMLButtonElement>(`button[aria-label="${desired}"]`)!.click();
    harness.detectChanges();
    expect(calendar.matches(':popover-open')).toBeFalse();
    expect(date.textContent).toContain(desired);
  });
});
