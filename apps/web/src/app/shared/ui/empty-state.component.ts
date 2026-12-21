import { ChangeDetectionStrategy, Component, input } from "@angular/core";

@Component({
  selector: "isumi-empty-state",
  standalone: true,
  host: {
    class: "block rounded-xl bg-card p-6 text-muted-foreground items-center flex flex-col text-center"
  },
  template: `
    <span class="mb-4 grid size-10 place-items-center rounded-md bg-secondary text-muted-foreground" aria-hidden="true">
      <ng-content select="[icon]" />
    </span>
    <h2 class="mb-2 mt-0 text-base font-semibold text-foreground">{{ title() }}</h2>
    <p class="m-0 max-w-[58ch] text-sm leading-6">{{ description() }}</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiEmptyStateComponent {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
