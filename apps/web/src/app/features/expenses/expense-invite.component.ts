import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from "@angular/core";
import { Router } from "@angular/router";
import { LucideUsers } from "@lucide/angular";
import { ExpensesService } from "../../core/api/expenses.service";
import { IsumiToastService } from "../../shared/ui";
import { IsumiInviteScreenComponent } from "../../shared/ui/invite-screen.component";

@Component({
  selector: "isumi-expense-invite",
  standalone: true,
  imports: [IsumiInviteScreenComponent, LucideUsers],
  template: `
    <isumi-invite-screen eyebrow="Convite para dividir gastos"
      description="Aceite o convite para ver os gastos, adicionar itens e acompanhar os acertos com o grupo."
      [roomName]="roomName()" [roomId]="roomId()" [joining]="joining()" (accept)="acceptInvite()">
      <svg icon lucideUsers class="size-6"></svg>
    </isumi-invite-screen>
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
