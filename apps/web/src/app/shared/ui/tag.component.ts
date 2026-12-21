import { ChangeDetectionStrategy, Component, ElementRef, OnChanges, OnInit, Renderer2, inject, input } from "@angular/core";
import { splitClasses } from "./class-list";

export type IsumiTagTone = "slate" | "zinc" | "primary" | "secondary" | "red" | "rose" | "amber" | "emerald" | "blue" | "indigo" | "violet" | "pink" | "cyan";
export type IsumiTagSize = "md" | "small";

@Component({
  selector: "isumi-tag",
  standalone: true,
  template: `
    <ng-content select="[icon]" />
    <span class="min-w-0 truncate">
      <ng-content />
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiTagComponent implements OnChanges, OnInit {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private appliedClasses: string[] = [];

  readonly tone = input<IsumiTagTone>("slate");
  readonly size = input<IsumiTagSize>("md");

  ngOnInit(): void {
    this.syncClasses();
  }

  ngOnChanges(): void {
    this.syncClasses();
  }

  private syncClasses(): void {
    for (const className of this.appliedClasses) {
      this.renderer.removeClass(this.element.nativeElement, className);
    }

    const toneClasses: Record<IsumiTagTone, string> = {
      slate: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
      zinc: "bg-zinc-600/30 text-zinc-800 dark:text-zinc-200",
      primary: "bg-primary/15 text-primary-text",
      secondary: "bg-secondary text-muted-foreground",
      red: "bg-red-500/15 text-red-700 dark:text-red-300",
      rose: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
      amber: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
      emerald: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
      blue: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
      indigo: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
      violet: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
      pink: "bg-pink-500/15 text-pink-700 dark:text-pink-300",
      cyan: "bg-cyan-500/15 text-cyan-800 dark:text-cyan-300"
    };
    const sizeClasses: Record<IsumiTagSize, string> = {
      md: "gap-1.5 rounded-md px-2.5 py-1.5 text-xs [&_[icon]]:size-3.5",
      small: "gap-1 rounded-sm px-2 py-1 text-caption [&_[icon]]:size-3"
    };

    this.appliedClasses = splitClasses(`inline-flex w-fit max-w-full items-center font-semibold leading-none [&_[icon]]:shrink-0 ${sizeClasses[this.size()]} ${toneClasses[this.tone()]}`);

    for (const className of this.appliedClasses) {
      this.renderer.addClass(this.element.nativeElement, className);
    }
  }
}
