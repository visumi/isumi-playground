import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from "@angular/core";
import { Router } from "@angular/router";
import { LucideRoute } from "@lucide/angular";
import { TripsService } from "../../core/api/trips.service";
import { IsumiToastService } from "../../shared/ui";
import { IsumiInviteScreenComponent } from "../../shared/ui/invite-screen.component";

@Component({
  selector: "isumi-trip-invite",
  standalone: true,
  imports: [IsumiInviteScreenComponent, LucideRoute],
  template: `
    <isumi-invite-screen eyebrow="Convite para planejar viagem"
      description="Aceite o convite para organizar lugares, dias e hospedagens com o grupo."
      [roomName]="roomTitle()" [roomId]="roomId()" [joining]="joining()" (accept)="acceptInvite()">
      <svg icon lucideRoute class="size-6"></svg>
    </isumi-invite-screen>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TripInviteComponent implements OnInit {
  private readonly trips = inject(TripsService);
  private readonly router = inject(Router);
  private readonly toast = inject(IsumiToastService);

  readonly roomId = input.required<string>();
  readonly joining = signal(false);
  readonly roomTitle = signal<string | null>(null);

  ngOnInit(): void {
    this.trips.invitePreview(this.roomId()).subscribe({
      next: ({ title }) => this.roomTitle.set(title)
    });
  }

  acceptInvite(): void {
    if (this.joining()) return;

    this.joining.set(true);
    this.trips.acceptRoom(this.roomId()).subscribe({
      next: () => void this.router.navigate(["/tools/trips", this.roomId(), "room"]),
      error: () => {
        this.toast.error("Não foi possível aceitar este convite. Confira o link ou tente de novo.");
        this.joining.set(false);
      },
      complete: () => this.joining.set(false)
    });
  }
}
