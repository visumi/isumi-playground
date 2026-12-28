import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { LucideArrowRight, LucideShieldCheck } from "@lucide/angular";
import { GradientAsciiComponent } from "../../features/login/gradient-ascii.component";
import { IsumiButtonComponent } from "./button.component";

/** Tela de convite para uma sala, com o mesmo fundo do login. O ícone entra por `[icon]`. */
@Component({
  selector: "isumi-invite-screen",
  standalone: true,
  imports: [GradientAsciiComponent, IsumiButtonComponent, LucideArrowRight, LucideShieldCheck],
  template: `
    <main class="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-background px-4 py-8 text-foreground" aria-labelledby="invite-title">
      <div class="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <isumi-gradient-ascii class="absolute inset-0 opacity-50 max-sm:opacity-100 max-sm:[-webkit-mask-image:linear-gradient(to_bottom,#000_45%,transparent_72%)] max-sm:[mask-image:linear-gradient(to_bottom,#000_45%,transparent_72%)]"></isumi-gradient-ascii>
      </div>
      <div class="pointer-events-none absolute inset-0 -z-10 bg-background/50" aria-hidden="true"></div>

      <div class="grid w-full max-w-120 gap-6">
        <div class="inline-flex items-center justify-center gap-3">
          <span class="grid size-14 place-items-center rounded-md bg-primary font-slab text-3xl font-semibold text-on-primary" aria-hidden="true">泉</span>
          <strong class="font-slab text-3xl font-semibold">playground.</strong>
        </div>

        <section class="grid gap-5 rounded-xl bg-card p-7 max-sm:p-5">
          <div class="grid justify-items-center gap-3 text-center">
            <span class="grid size-12 place-items-center rounded-full bg-primary/15 text-on-primary" aria-hidden="true">
              <ng-content select="[icon]" />
            </span>
            <p class="m-0 text-sm font-medium text-primary-text">{{ eyebrow() }}</p>
            <h1 id="invite-title" class="m-0 text-4xl font-bold leading-[1.1] text-balance max-sm:text-3xl">Entrar nesta sala?</h1>
            <p class="m-0 max-w-[46ch] text-sm leading-6 text-muted-foreground text-pretty">{{ description() }}</p>
          </div>

          <dl class="m-0 grid gap-1.5">
            <div class="flex items-center justify-between gap-4 rounded-lg bg-secondary px-3.5 py-2.5">
              <dt class="shrink-0 text-xs font-medium text-muted-foreground">Nome da sala</dt>
              <dd class="m-0 min-w-0"><code class="block truncate rounded-sm bg-background px-2.5 py-1.5 font-mono text-sm font-semibold">{{ roomName() || "Carregando..." }}</code></dd>
            </div>
            <div class="flex items-center justify-between gap-4 rounded-lg bg-secondary px-3.5 py-2.5">
              <dt class="shrink-0 text-xs font-medium text-muted-foreground">ID da sala</dt>
              <dd class="m-0 min-w-0"><code class="block truncate rounded-sm bg-background px-2.5 py-1.5 font-mono text-sm font-semibold">{{ shortRoomId() }}</code></dd>
            </div>
          </dl>

          <div class="grid gap-3">
            <isumi-button size="lg" fullWidth [loading]="joining()" (click)="accept.emit()">
              <svg icon lucideArrowRight class="size-4" aria-hidden="true"></svg>
              Aceitar convite
            </isumi-button>

            <div class="flex items-center justify-center gap-2 text-xs font-medium text-subtle">
              <svg lucideShieldCheck class="size-4 text-primary-text" aria-hidden="true"></svg>
              Login necessário para aceitar
            </div>
          </div>
        </section>
      </div>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiInviteScreenComponent {
  readonly eyebrow = input.required<string>();
  readonly description = input.required<string>();
  readonly roomName = input<string | null>(null);
  readonly roomId = input.required<string>();
  readonly joining = input(false);
  readonly accept = output<void>();

  readonly shortRoomId = computed(() => {
    const roomId = this.roomId();
    return roomId.length > 12 ? `${roomId.slice(0, 8)}...${roomId.slice(-4)}` : roomId;
  });
}
