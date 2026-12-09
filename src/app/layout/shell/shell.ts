import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { MatToolbar } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';
import { Auth } from '../../core/services/auth';
import { Refresh } from '../../core/services/refresh';
import { TransactionDialog } from '../../pages/transaction-dialog/transaction-dialog';
import { InstallButton } from '../../shared/install-button/install-button';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatSidenavContainer, MatSidenav, MatSidenavContent, MatToolbar, MatIcon, MatIconButton, MatButton, MatMenu, MatMenuItem, MatMenuTrigger, TranslatePipe, InstallButton],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(Auth);
  private readonly dialog = inject(MatDialog);
  private readonly refresh = inject(Refresh);
  private readonly sidenav = viewChild.required(MatSidenav);

  protected readonly mobile = toSignal(inject(BreakpointObserver).observe('(max-width: 900px)').pipe(map((r) => r.matches)), { initialValue: false });
  protected readonly items = [
    { path: '/', label: 'nav.home', icon: 'space_dashboard' },
    { path: '/movimientos', label: 'nav.transactions', icon: 'swap_vert' },
    { path: '/cuentas', label: 'nav.accounts', icon: 'account_balance' },
    { path: '/categorias', label: 'nav.categories', icon: 'category' },
    { path: '/frecuentes', label: 'nav.recurring', icon: 'event_repeat' },
    { path: '/deudas', label: 'nav.debts', icon: 'credit_score' },
    { path: '/pronostico', label: 'nav.forecast', icon: 'query_stats' },
    { path: '/reportes', label: 'nav.reports', icon: 'monitoring' },
  ];

  constructor() { this.auth.refreshProfile(); }

  protected closeIfMobile() { if (this.mobile()) this.sidenav().close(); }

  protected newTransaction() {
    this.dialog.open(TransactionDialog).afterClosed().subscribe((saved) => saved && this.refresh.bump());
  }
}
