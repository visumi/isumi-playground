import { ChangeDetectionStrategy, Component, DestroyRef, HostListener, inject, signal } from "@angular/core";
import { LucideScale, LucideLayoutDashboard, LucideLogOut, LucideMoon, LucideRoute, LucideSheet, LucideShieldCheck, LucideSun } from "@lucide/angular";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { AuthService } from "../../core/auth/auth.service";
import { ThemeService } from "../../core/theme/theme.service";
import { IsumiAvatarComponent, IsumiButtonComponent, IsumiNavItemDirective } from "../../shared/ui";
import { environment } from "../../../environments/environment";

@Component({
  selector: "isumi-shell",
  standalone: true,
  imports: [IsumiAvatarComponent, IsumiButtonComponent, IsumiNavItemDirective, LucideScale, LucideLayoutDashboard, LucideLogOut, LucideMoon, LucideRoute, LucideSheet, LucideShieldCheck, LucideSun, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: "./shell.component.html",
  styleUrl: "./shell.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShellComponent {
  readonly auth = inject(AuthService);
  readonly themeService = inject(ThemeService);
  readonly appVersion = environment.appVersion;
  readonly accountMenuOpen = signal(false);
  // Tab bar do celular: some depois de alguns segundos sem interação e volta ao primeiro toque, rolagem ou tecla.
  readonly navHidden = signal(false);
  private idleTimer = 0;

  constructor() {
    this.wakeNav();
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.idleTimer);
      document.documentElement.removeAttribute("data-idle");
    });
  }

  @HostListener("document:pointerdown")
  @HostListener("document:keydown")
  @HostListener("window:scroll")
  wakeNav(): void {
    this.setIdle(false);
    clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => this.setIdle(true), 3500);
  }

  // O atributo no <html> deixa outros controles fixos, como o botão flutuante, seguirem a mesma regra.
  private setIdle(idle: boolean): void {
    this.navHidden.set(idle);
    document.documentElement.toggleAttribute("data-idle", idle);
  }

  @HostListener("document:click")
  closeAccountMenu(): void {
    this.accountMenuOpen.set(false);
  }

  @HostListener("document:keydown.escape")
  closeAccountMenuFromEscape(): void {
    this.accountMenuOpen.set(false);
  }

  toggleAccountMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.accountMenuOpen.update((open) => !open);
  }

  logout(): void {
    this.accountMenuOpen.set(false);
    this.auth.logout();
  }
}
