import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal } from "@angular/core";
import { Router } from "@angular/router";
import { LucideArrowRight, LucideShieldCheck, LucideUsers } from "@lucide/angular";
import { ExpensesService } from "../../core/api/expenses.service";
import { IsumiButtonComponent, IsumiToastService } from "../../shared/ui";

@Component({
  selector: "isumi-expense-invite",
  standalone: true,
  imports: [IsumiButtonComponent, LucideArrowRight, LucideShieldCheck, LucideUsers],
  template: `
    <section class="grid min-h-screen place-items-center bg-background px-4 py-8 text-foreground" aria-labelledby="invite-title">
      <div class="grid w-full max-w-140 gap-6">
        <div class="inline-flex items-center justify-center gap-3">
          <span class="relative left-0.5 grid h-10 w-10 place-items-center rounded-sm bg-primary font-slab text-2xl font-semibold text-primary-foreground" aria-hidden="true">泉</span>
          <strong class="font-semibold font-slab text-2xl text-primary-foreground">playground.</strong>
        </div>

        <section class="overflow-hidden rounded-lg bg-card p-7 text-card-foreground">
          <div class="grid gap-7">
            <div class="grid justify-items-center gap-4 text-center">
              <span class="grid size-12 place-items-center rounded-md bg-primary text-primary-foreground" aria-hidden="true">
                <svg lucideUsers class="size-6"></svg>
              </span>

              <div class="grid gap-3 ">
                <p class="m-0 text-sm font-medium text-primary">Convite para dividir gastos</p>
                <h1 id="invite-title" class="m-0 text-4xl font-semibold leading-tight text-balance max-sm:text-3xl">
                  Entrar nesta sala?
                </h1>
                <p class="m-0 max-w-[46ch] leading-6 text-muted-foreground text-pretty">
                  Aceite o convite para ver os gastos, adicionar itens e acompanhar os acertos com o grupo.
                </p>
              </div>
            </div>

            <div class="grid gap-3 rounded-md bg-secondary px-4 py-3">
              <div class="flex items-center justify-between gap-4 max-sm:grid max-sm:gap-2">
                <span class="text-sm font-medium text-muted-foreground">Nome da sala</span>
                <span class="min-w-0 truncate text-right font-medium text-foreground max-sm:text-left">{{ roomName() || "Carregando..." }}</span>
              </div>
              <div class="flex items-center justify-between gap-4 border-t border-border pt-3 max-sm:grid max-sm:gap-2">
              <span class="text-sm font-medium text-muted-foreground">ID da sala</span>
              <code class="min-w-0 truncate rounded-sm bg-background px-2.5 py-1.5 font-mono text-sm font-semibold text-foreground">
                {{ shortRoomId() }}
              </code>
              </div>
            </div>

            <div class="grid gap-3">
              <isumi-button size="lg" fullWidth [loading]="joining()" (click)="acceptInvite()">
                <svg icon lucideArrowRight class="size-4" aria-hidden="true"></svg>
                Aceitar convite
              </isumi-button>

              <div class="flex items-center justify-center gap-2 text-xs font-medium text-subtle">
                <svg lucideShieldCheck class="size-4 text-primary" aria-hidden="true"></svg>
                Login necessário para aceitar
              </div>
            </div>
          </div>
        </section>
      </div>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExpenseInviteComponent implements OnInit {
  private readonly expenses = inject(ExpensesService);
  private readonly router = inject(Router);
  private readonly toast = inject(IsumiToastService);

  readonly roomId = input.required<string>();
  readonly invite = input<string>();
  readonly joining = signal(false);
  readonly roomName = signal<string | null>(null);
  readonly shortRoomId = computed(() => {
    const roomId = this.roomId();
    return roomId.length > 12 ? `${roomId.slice(0, 8)}...${roomId.slice(-4)}` : roomId;
  });

  ngOnInit(): void {
    this.expenses.invitePreview(this.roomId()).subscribe({
      next: ({ name }) => this.roomName.set(name)
    });
  }

  acceptInvite(): void {
    if (this.joining()) {
      return;
    }

    this.joining.set(true);

    this.expenses.acceptRoom(this.roomId(), this.invite()).subscribe({
      next: () => void this.router.navigate(["/tools/expenses", this.roomId(), "room"]),
      error: () => {
        this.toast.error("Não foi possível aceitar este convite. Confira o link ou tente de novo.", { id: "expense-invite-accept-error" });
        this.joining.set(false);
      },
      complete: () => this.joining.set(false)
    });
  }
}
