import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { demoPassword } from '../../core/demo-data';
import { WorkspaceService } from '../../core/workspace.service';
import { DialogComponent } from '../../shared/dialog.component';
import { IconComponent } from '../../shared/icon.component';

@Component({
  imports: [ReactiveFormsModule, IconComponent, DialogComponent],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  readonly workspace = inject(WorkspaceService);
  private readonly router = inject(Router);
  readonly showPassword = signal(false);
  readonly recovery = signal(false);
  readonly demo = signal(false);
  readonly error = signal('');
  readonly demoPassword = demoPassword;
  readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: Validators.required }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required })
  });

  signIn(): void {
    const { username, password } = this.form.getRawValue();
    if (!username.trim() || !password) {
      this.error.set('Informe o nome de usuário e a senha.');
      return;
    }
    if (this.workspace.signIn(username, password)) void this.router.navigate(['/']);
    else this.error.set('Nome de usuário ou senha inválidos.');
  }

  signInDemo(id: string): void {
    if (this.workspace.signInDemo(id)) void this.router.navigate(['/']);
    else this.error.set('Este perfil demonstrativo está inativo.');
  }
}
