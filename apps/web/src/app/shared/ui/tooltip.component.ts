import { ChangeDetectionStrategy, Component, input } from "@angular/core";

@Component({
  selector: "isumi-tooltip",
  standalone: true,
  host: {
    class: "group/tooltip relative inline-flex"
  },
  template: `
    <span
      class="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 inline-flex w-max max-w-64 -translate-x-1/2 translate-y-1 items-center justify-center gap-1.5 text-center rounded-md bg-foreground px-2.5 py-1.5 text-xs font-medium text-background opacity-0 shadow-xl shadow-black/20 transition-[opacity,transform] duration-150 ease-out group-hover/tooltip:translate-y-0 group-hover/tooltip:opacity-100 group-focus-within/tooltip:translate-y-0 group-focus-within/tooltip:opacity-100"
      role="tooltip"
    >
      {{ label() }}
      <ng-content select="[tooltip]" />
    </span>
    <ng-content />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiTooltipComponent {
  readonly label = input("");
}
