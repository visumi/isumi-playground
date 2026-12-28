import { DatePipe } from "@angular/common";
import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, OnInit, inject, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { LucideArrowRight, LucideCalendarDays, LucideMapPin, LucidePlus, LucideRoute, LucideX } from "@lucide/angular";
import { firstValueFrom } from "rxjs";
import { CreateTripRequest, TripRoomSummary } from "../../core/api/api.types";
import { TripsService } from "../../core/api/trips.service";
import {
  IsumiAvatarGroupComponent,
  IsumiButtonComponent,
  IsumiEmptyStateComponent,
  IsumiModalService,
  IsumiPageHeaderComponent,
  IsumiTagComponent,
  IsumiToastService,
  injectIsumiModalRef
} from "../../shared/ui";

@Component({
  selector: "isumi-create-trip-modal",
  standalone: true,
  imports: [
    FormsModule,
    IsumiButtonComponent,
    LucideRoute,
    LucideX
  ],
  template: `
    <form class="flex max-h-[calc(min(720px,calc(100dvh-32px))-40px)] min-h-0 flex-col gap-4 overflow-hidden max-sm:max-h-[calc(100dvh-112px)]" (ngSubmit)="submit()">
      <header class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <h2 class="m-0 inline-flex items-center gap-2 text-xl font-semibold">
            <span class="grid size-8 place-items-center rounded-md bg-primary/15 text-on-primary">
              <svg lucideRoute class="size-4" aria-hidden="true"></svg>
            </span>
            Nova viagem
          </h2>
          <p class="m-0 mt-1 max-w-[52ch] text-sm leading-6 text-muted-foreground">
            Defina o destino e o período para preparar os dias do roteiro.
          </p>
        </div>
        <isumi-button class="max-sm:hidden" variant="ghost" size="sm" iconOnly ariaLabel="Fechar modal" type="button" (click)="modalRef.close()">
          <svg icon lucideX class="size-4" aria-hidden="true"></svg>
          Fechar
        </isumi-button>
      </header>

      <div class="grid min-h-0 flex-1 auto-rows-max content-start gap-3 overflow-y-auto p-1.5">
        <label class="field-tile">
          <span class="text-xs font-medium text-muted-foreground">Nome da viagem</span>
          <input #titleInput class="field-input" name="title" [ngModel]="title()" (ngModelChange)="title.set($event.slice(0, 120))"
            maxlength="120" autocomplete="off" placeholder="Férias em Buenos Aires" required>
        </label>

        <label class="field-tile">
          <span class="text-xs font-medium text-muted-foreground">Destino</span>
          <input class="field-input" name="destination" [ngModel]="destination()" (ngModelChange)="destination.set($event.slice(0, 160))"
            maxlength="160" autocomplete="off" placeholder="Buenos Aires, Argentina" required>
        </label>

        <div class="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <label class="field-tile">
          <span class="text-xs font-medium text-muted-foreground">Primeiro dia</span>
          <input class="field-input" type="date" name="startDate" [ngModel]="startDate()" (ngModelChange)="startDate.set($event)" required>
        </label>
        <label class="field-tile">
          <span class="text-xs font-medium text-muted-foreground">Último dia</span>
          <input class="field-input" type="date" name="endDate" [ngModel]="endDate()" (ngModelChange)="endDate.set($event)" required>
        </label>
        </div>
      </div>

      <footer class="flex justify-end gap-2 max-sm:grid max-sm:grid-cols-1">
        <isumi-button mobileFull variant="secondary" type="button" [disabled]="modalRef.processing()" (click)="modalRef.close()">Cancelar</isumi-button>
        <isumi-button mobileFull type="submit" [loading]="modalRef.processing()">
          Criar viagem
        </isumi-button>
      </footer>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CreateTripModalComponent {
  readonly modalRef = injectIsumiModalRef<unknown, CreateTripRequest>();
  private readonly titleInput = viewChild<ElementRef<HTMLInputElement>>("titleInput");
  readonly title = signal("");
  readonly destination = signal("");
  readonly startDate = signal(new Date().toISOString().slice(0, 10));
  readonly endDate = signal(new Date(Date.now() + 4 * 86_400_000).toISOString().slice(0, 10));

  constructor() {
    afterNextRender(() => this.titleInput()?.nativeElement.focus());
  }

  submit(): void {
    const title = this.title().trim();
    const destination = this.destination().trim();

    if (!title || !destination || !this.startDate() || !this.endDate()) {
      return;
    }

    void this.modalRef.submit({
      title,
      destination,
      startDate: this.startDate(),
      endDate: this.endDate(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo"
    });
  }
}

@Component({
  selector: "isumi-trips",
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    IsumiAvatarGroupComponent,
    IsumiButtonComponent,
    IsumiEmptyStateComponent,
    IsumiPageHeaderComponent,
    IsumiTagComponent,
    LucideArrowRight,
    LucideCalendarDays,
    LucideMapPin,
    LucidePlus,
    LucideRoute
  ],
  templateUrl: "./trips.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TripsComponent implements OnInit {
  private readonly trips = inject(TripsService);
  private readonly router = inject(Router);
  private readonly toast = inject(IsumiToastService);
  private readonly modal = inject(IsumiModalService);
  readonly rooms = signal<TripRoomSummary[]>([]);
  readonly loading = signal(true);
  readonly creating = signal(false);

  async ngOnInit(): Promise<void> {
    await this.refresh();
  }

  openCreateModal(): void {
    this.modal.open<CreateTripModalComponent, unknown, CreateTripRequest>(CreateTripModalComponent, {
      ariaLabel: "Criar viagem",
      panelClass: "sm:w-[min(100%,600px)]",
      onSubmit: async (payload) => {
        this.creating.set(true);
        try {
          const snapshot = await firstValueFrom(this.trips.create(payload));
          await this.router.navigate(["/tools/trips", snapshot.room.id, "room"]);
        } catch (error) {
          this.toast.error("Não foi possível criar a viagem.");
          throw error;
        } finally {
          this.creating.set(false);
        }
      }
    });
  }

  private async refresh(): Promise<void> {
    this.loading.set(true);
    try {
      this.rooms.set(await firstValueFrom(this.trips.list()));
    } catch {
      this.toast.error("Não foi possível carregar suas viagens.");
    } finally {
      this.loading.set(false);
    }
  }
}
