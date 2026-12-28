import { ChangeDetectionStrategy, Component, computed, effect, input, linkedSignal, model, signal, untracked } from "@angular/core";
import { LucideGoal, LucidePencil } from "@lucide/angular";
import { formatBrl, maskMoney } from "../../shared/utils/money";
import { tween } from "../../shared/utils/tween";

const STEP_CENTS = 5_000;
const SCALE_ROUND_CENTS = 10_000;
const MAX_DIGITS = 9;
const BAR_COUNT = 48;
/** Fração da escala em que o arraste gruda na sobra. */
const SNAP_RATIO = 0.025;

/** Limite variável: arraste a barra ou digite o valor. A escala vai até o total de entradas. */
@Component({
  selector: "isumi-variable-limit-slider",
  standalone: true,
  imports: [LucideGoal, LucidePencil],
  template: `
    <div class="grid gap-2">
      <label class="group grid min-w-0 cursor-text justify-self-start gap-0.5">
        <span class="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <svg lucideGoal class="size-3.5 text-warning" aria-hidden="true"></svg>
          Configurar limite variável
        </span>
        <span class="flex items-baseline gap-1.5">
          <span class="text-base font-medium text-muted-foreground" aria-hidden="true">R$</span>
          <input class="min-w-[4ch] max-w-full border-0 bg-transparent p-0 text-3xl font-semibold tabular-nums text-foreground outline-none [field-sizing:content]"
            type="text" inputmode="numeric" name="variableLimit" [value]="text()" (input)="onType($event)">
          <svg lucidePencil class="size-3.5 self-center text-subtle group-focus-within:invisible" aria-hidden="true"></svg>
        </span>
      </label>

      <div class="relative h-12" [style.--p]="ratio(shown())">
        <!-- Régua: os tracinhos crescem perto do marcador; o verde marca a sobra e o vermelho, o que passa dela. -->
        <div class="absolute inset-y-0 left-2.5 right-2.5" aria-hidden="true">
          <div class="flex h-full items-center justify-between">
            @for (bar of bars(); track $index) {
            <span class="w-[3px] rounded-full transition-[height,background-color] duration-200 ease-out motion-reduce:transition-none"
              [class]="bar.tone" [style.height.%]="bar.height"></span>
            }
          </div>
          <span class="absolute inset-y-0 w-1.5 -translate-x-1/2 rounded-full ring-4 ring-card" [class]="overFree() && shown() > freeCents()! ? 'bg-destructive' : 'bg-warning'"
            style="left: calc(var(--p) * 100%)"></span>
        </div>

        <input class="peer absolute inset-0 m-0 size-full cursor-grab touch-pan-y appearance-none bg-transparent opacity-0 active:cursor-grabbing [&::-moz-range-thumb]:w-5 [&::-webkit-slider-thumb]:h-12 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none"
          type="range" min="0" [max]="scale()" [step]="step" [value]="cents()" (input)="onSlide($event)"
          (pointerdown)="dragging = true" (pointerup)="dragging = false" (pointercancel)="dragging = false"
          aria-label="Ajustar limite variável" [attr.aria-valuetext]="valueText()">

        <span class="pointer-events-none absolute -inset-x-1 -inset-y-1 rounded-md peer-focus-visible:ring-2 peer-focus-visible:ring-primary-text/60" aria-hidden="true"></span>
      </div>

      @if (overFree()) {
      <span class="text-xs font-medium tabular-nums text-destructive">{{ money(cents() - freeCents()!) }} acima da sobra</span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VariableLimitSliderComponent {
  readonly cents = model.required<number>();
  readonly savedCents = input.required<number>();
  readonly incomeCents = input.required<number>();
  readonly fixedCents = input.required<number>();
  /** Preenche a régua de zero até o limite ao aparecer. */
  readonly intro = input(false);
  /** Valor desenhado na régua; só difere de cents durante a entrada. */
  readonly shown = signal(0);
  private introPending = true;

  constructor() {
    effect((onCleanup) => {
      const target = this.cents();

      untracked(() => {
        if (this.introPending && this.intro()) {
          onCleanup(tween(this.shown, target, 800, 3));
        } else {
          this.shown.set(target);
        }
        this.introPending = false;
      });
    });
  }

  readonly step = STEP_CENTS;
  dragging = false;
  readonly money = formatBrl;
  readonly text = computed(() => maskMoney(String(this.cents())));
  /** Entradas menos fixos (pode ser negativa); null enquanto o mês não tem entradas. */
  readonly freeCents = computed(() => this.incomeCents() > 0 ? this.incomeCents() - this.fixedCents() : null);
  readonly overFree = computed(() => this.freeCents() !== null && this.cents() > this.freeCents()!);

  private readonly baseScale = computed(() => {
    const income = this.incomeCents();
    const max = income > 0
      ? Math.max(income, this.savedCents())
      : Math.max(this.savedCents() * 1.5, 500_000);

    return Math.ceil(max / SCALE_ROUND_CENTS) * SCALE_ROUND_CENTS;
  });

  // A escala só cresce enquanto a base não muda: encolher durante o arraste faria o marcador fugir do dedo.
  readonly scale = linkedSignal<{ base: number; cents: number }, number>({
    source: () => ({ base: this.baseScale(), cents: this.cents() }),
    computation: ({ base, cents }, previous) =>
      Math.max(base, Math.ceil(cents / SCALE_ROUND_CENTS) * SCALE_ROUND_CENTS, previous?.source.base === base ? previous.value : 0)
  });

  readonly valueText = computed(() => {
    const free = this.freeCents();

    if (free === null) {
      return formatBrl(this.cents());
    }

    return this.overFree()
      ? `${formatBrl(this.cents())}, ${formatBrl(this.cents() - free)} acima da sobra`
      : `${formatBrl(this.cents())}, sobra livre ${formatBrl(free - this.cents())}`;
  });

  readonly bars = computed(() => {
    const value = this.ratio(this.shown());
    const free = this.freeCents();
    const freeIndex = free !== null && free > 0 ? Math.min(BAR_COUNT - 1, Math.floor(this.ratio(free) * BAR_COUNT)) : -1;
    const overFrom = this.overFree() ? this.ratio(Math.max(0, free!)) : 1;

    return Array.from({ length: BAR_COUNT }, (_, index) => {
      const at = (index + 0.5) / BAR_COUNT;
      const distance = (at - value) * BAR_COUNT;
      const swell = 55 * Math.exp(-(distance * distance) / 12);

      if (index === freeIndex) {
        return { height: 85, tone: "bg-success" };
      }

      return {
        height: Math.round(35 + swell),
        tone: at > value ? "bg-secondary" : at > overFrom ? "bg-destructive" : "bg-warning"
      };
    });
  });

  ratio(cents: number): number {
    return Math.min(1, Math.max(0, cents / this.scale()));
  }

  onSlide(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    const free = this.freeCents();
    // Só no arraste: pelo teclado, o encaixe prenderia o marcador na sobra.
    const snap = this.dragging && free !== null && free > 0 && Math.abs(value - free) <= this.scale() * SNAP_RATIO;

    this.cents.set(snap ? free : value);
  }

  // Máscara de moeda, como no modal de transação: os dígitos entram pela direita.
  onType(event: Event): void {
    const field = event.target as HTMLInputElement;
    const cents = Number(field.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, MAX_DIGITS));

    this.cents.set(cents);
    field.value = maskMoney(String(cents));
  }

}
