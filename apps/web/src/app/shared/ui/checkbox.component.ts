import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output } from "@angular/core";
import { LucideClock } from "@lucide/angular";

export type IsumiCheckboxVariant = "primary" | "secondary" | "success";

@Component({
  selector: "isumi-checkbox",
  standalone: true,
  imports: [LucideClock],
  template: `
    <label [class]="labelClasses()">
      <span class="relative grid size-5 shrink-0 place-items-center rounded-full border transition-colors" [class]="boxClasses()">
        <input
          class="peer absolute inset-0 m-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
          [class.!cursor-default]="readonly()"
          type="checkbox"
          [checked]="checked()"
          [disabled]="disabled() || loading() || readonly()"
          [attr.aria-label]="ariaLabel()"
          (change)="checkedChange.emit($any($event.target).checked)"
        >
        @if (loading()) {
          <span class="size-3 animate-spin rounded-full border-2 border-current border-t-transparent text-muted-foreground" aria-hidden="true"></span>
        } @else if (waiting()) {
          <svg lucideClock class="size-3.5 text-amber-300" aria-hidden="true"></svg>
        } @else if (checked()) {
          <svg class="size-3.5" [class]="variant() === 'success' ? 'text-on-success' : 'text-primary-foreground'" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        }
      </span>
      <span class="min-w-0">
        <ng-content />
      </span>
    </label>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiCheckboxComponent {
  readonly checked = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  /** Só exibe o estado: não clica, mas sem a opacidade de desabilitado. */
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly waiting = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | null>(null);
  readonly variant = input<IsumiCheckboxVariant>("primary");
  readonly checkedChange = output<boolean>();

  readonly labelClasses = computed(() =>
    `inline-flex min-w-0 items-center gap-2 text-sm font-medium ${this.disabled() || this.loading() ? "cursor-not-allowed opacity-50" : this.readonly() ? "cursor-default" : "cursor-pointer"}`
  );

  readonly boxClasses = computed(() => {
    const checkedClasses: Record<IsumiCheckboxVariant, string> = {
      primary: "border-primary bg-primary",
      secondary: "border-border bg-card",
      success: "border-transparent bg-success/15"
    };

    if (this.waiting()) {
      return "border-transparent bg-amber-500/15";
    }

    if (this.disabled() || this.loading() || this.readonly()) {
      return this.checked()
        ? checkedClasses[this.variant()]
        : "border-border bg-card";
    }

    return this.checked()
      ? `${checkedClasses[this.variant()]} focus-within:ring-4 focus-within:ring-primary-text/20`
      : "border-border bg-card hover:border-primary-text/70 focus-within:ring-4 focus-within:ring-primary-text/20";
  });
}
