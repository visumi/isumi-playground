import { ChangeDetectionStrategy, Component, input } from "@angular/core";

@Component({
  selector: "isumi-page-header",
  standalone: true,
  template: `
    <header class="flex items-end justify-between gap-6 pb-2 max-md:gap-4">
      <div class="min-w-0">
        @if (eyebrow()) {
          <p class="mb-2 text-sm font-medium text-primary-text">{{ eyebrow() }}</p>
        }
        <h1 class="m-0 truncate text-4xl font-bold leading-[1.1] max-sm:text-3xl" [id]="titleId()">{{ title() }}</h1>
      </div>

      @if (description()) {
        <span class="max-w-[32ch] text-sm leading-6 text-muted-foreground">{{ description() }}</span>
      }

      <ng-content select="[actions]" />
    </header>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiPageHeaderComponent {
  readonly eyebrow = input<string>();
  readonly title = input.required<string>();
  readonly titleId = input<string>();
  readonly description = input<string>();
}
