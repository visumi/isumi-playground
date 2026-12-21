import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";

@Component({
  selector: "isumi-tab",
  standalone: true,
  host: {
    class: "inline-block",
    "[class.w-full]": "fullWidth()"
  },
  template: `
    <button
      type="button"
      role="tab"
      [disabled]="disabled()"
      [attr.aria-selected]="selected()"
      [attr.tabindex]="selected() ? 0 : -1"
      [class]="tabClasses()">
      <span class="min-w-0 truncate text-center">
        <ng-content />
      </span>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiTabComponent {
  readonly selected = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly fullWidth = input(false, { transform: booleanAttribute });

  readonly tabClasses = computed(() => {
    const stateClasses = this.selected()
      ? "bg-card text-foreground shadow-sm shadow-black/15 dark:bg-[#636366]"
      : "bg-transparent text-muted-foreground hover:text-foreground";
    const widthClass = this.fullWidth() ? "w-full" : "";

    return `relative inline-flex min-h-9 items-center justify-center rounded-[0.5625rem] px-3 text-sm font-semibold no-underline transition-[background-color,color,box-shadow] duration-200 active:scale-[0.97] hover:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40 ${stateClasses} ${widthClass}`;
  });
}
