import { ChangeDetectionStrategy, Component, booleanAttribute, input, model, signal } from "@angular/core";
import { LucideDynamicIcon, type LucideIconInput } from "@lucide/angular";

export interface IsumiChoiceOption {
  value: string;
  label: string;
  /** Cor hex do ícone e do destaque quando selecionado. */
  color?: string;
  icon?: LucideIconInput;
  /** URL de uma imagem (logo); se falhar ao carregar, cai para o `icon`. */
  logo?: string;
  /** Foto de pessoa (`null` mostra as iniciais); definido, o seletor exibe um avatar no lugar do ícone. */
  picture?: string | null;
}

let nextChoiceChipsId = 0;

/** Escolha de uma opção entre várias, em chips com ícone e cor. Usa radios nativos (teclado e leitor de tela). */
@Component({
  selector: "isumi-choice-chips",
  standalone: true,
  imports: [LucideDynamicIcon],
  host: { class: "grid gap-1.5" },
  template: `
    <span class="px-1 text-xs font-medium text-muted-foreground" [class.sr-only]="tiles()" [id]="groupId + '-label'">{{ label() }}</span>
    <div [class]="tiles() ? 'grid grid-cols-2 gap-2 sm:grid-cols-4' : 'flex flex-wrap gap-1.5'" role="radiogroup" [attr.aria-labelledby]="groupId + '-label'">
      @for (option of options(); track option.value) {
      <label class="relative cursor-pointer has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60" [style.--chip]="option.color || null">
        <input
          type="radio"
          class="peer sr-only"
          [name]="groupId"
          [value]="option.value"
          [checked]="option.value === value()"
          [disabled]="disabled()"
          (change)="value.set(option.value)">
        <span [class]="tiles()
          ? 'flex h-full flex-col items-center justify-center gap-2 rounded-lg px-2 py-4 text-center text-sm font-medium bg-[color-mix(in_oklab,var(--chip,var(--color-primary))_18%,var(--color-card))] text-[color-mix(in_oklab,var(--chip,var(--color-primary))_25%,var(--color-foreground))] transition-[filter,background-color,box-shadow] duration-150 hover:brightness-125 peer-checked:bg-[color-mix(in_oklab,var(--chip,var(--color-primary))_36%,var(--color-card))] peer-checked:font-semibold peer-checked:shadow-[inset_0_0_0_2px_var(--chip,var(--color-primary))] peer-focus-visible:ring-2 peer-focus-visible:ring-ring/70 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none'
          : 'inline-flex min-h-9 items-center gap-1.5 rounded-full bg-secondary px-3 text-sm font-medium text-muted-foreground transition-[background-color,color,box-shadow] duration-150 hover:text-foreground peer-checked:bg-[color-mix(in_oklab,var(--chip,var(--color-primary))_20%,transparent)] peer-checked:font-semibold peer-checked:text-[color-mix(in_oklab,var(--chip,var(--color-primary))_40%,var(--foreground))] peer-checked:shadow-[inset_0_0_0_2px_var(--chip,var(--color-primary))] peer-focus-visible:ring-2 peer-focus-visible:ring-ring/70 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none'">
          @if (option.logo && !failedLogos().has(option.value)) {
          <img [src]="option.logo" alt="" class="size-4 shrink-0 object-contain" (error)="markLogoFailed(option.value)">
          } @else if (option.icon && tiles()) {
          <span class="grid size-10 place-items-center rounded-full bg-[color-mix(in_oklab,var(--chip,var(--color-primary))_20%,transparent)]" aria-hidden="true">
            <svg [lucideIcon]="option.icon" class="size-5"></svg>
          </span>
          } @else if (option.icon) {
          <svg [lucideIcon]="option.icon" class="size-4 shrink-0" [style.color]="option.color || null" aria-hidden="true"></svg>
          }
          {{ option.label }}
        </span>
      </label>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiChoiceChipsComponent {
  readonly options = input.required<readonly IsumiChoiceOption[]>();
  readonly label = input.required<string>();
  readonly disabled = input(false);
  /** Blocos em grade tingidos com a cor da opção, sem rótulo visível; para poucas opções. */
  readonly tiles = input(false, { transform: booleanAttribute });
  readonly value = model<string>("");

  readonly groupId = `isumi-choice-chips-${nextChoiceChipsId++}`;
  readonly failedLogos = signal<ReadonlySet<string>>(new Set());

  markLogoFailed(id: string): void {
    this.failedLogos.update((failed) => new Set(failed).add(id));
  }
}
