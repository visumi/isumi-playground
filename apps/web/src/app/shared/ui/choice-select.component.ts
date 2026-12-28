import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, input, model, signal, viewChild } from "@angular/core";
import { LucideCheck, LucideChevronDown, LucideDynamicIcon } from "@lucide/angular";
import { IsumiAvatarComponent } from "./avatar.component";
import type { IsumiChoiceOption } from "./choice-chips.component";
import { positionPopover } from "./popover-position";

let nextChoiceSelectId = 0;

/**
 * Seletor de uma opção entre várias, com ícone e cor em cada item.
 * Gatilho no formato dos tiles da tela; a lista abre como popover (fica acima de modais).
 */
@Component({
  selector: "isumi-choice-select",
  standalone: true,
  imports: [NgTemplateOutlet, IsumiAvatarComponent, LucideCheck, LucideChevronDown, LucideDynamicIcon],
  host: { class: "block" },
  template: `
    <button
      #trigger
      type="button"
      class="flex w-full items-center justify-between gap-3 rounded-lg bg-secondary px-3.5 py-2.5 text-left transition-shadow enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-text/20 disabled:cursor-not-allowed disabled:opacity-60"
      aria-haspopup="listbox"
      [attr.aria-expanded]="isOpen()"
      [attr.aria-controls]="panelId"
      [attr.aria-label]="ariaLabel() || label()"
      [disabled]="disabled()"
      (click)="toggle()"
      (keydown)="onKeydown($event)"
      (blur)="close(false)">
      <span class="grid min-w-0 gap-1">
        <span class="text-xs font-medium text-muted-foreground">{{ label() }}</span>
        @if (selected(); as current) {
        <span class="flex min-w-0 items-center gap-2">
          <ng-container [ngTemplateOutlet]="badge" [ngTemplateOutletContext]="{ $implicit: current }" />
          <span class="min-w-0 truncate text-sm font-semibold">{{ current.label }}</span>
        </span>
        }
      </span>
      <svg lucideChevronDown class="size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none" [class.rotate-180]="isOpen()" aria-hidden="true"></svg>
    </button>

    <div
      #panel
      popover="manual"
      role="listbox"
      [id]="panelId"
      [attr.aria-label]="ariaLabel() || label()"
      class="m-0 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-card p-1.5 text-sm text-foreground shadow-[0_16px_40px_-12px_rgb(28_28_30/0.5)]">
      @for (option of options(); track option.value; let index = $index) {
      <div
        role="option"
        class="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 data-[active=true]:bg-secondary aria-selected:font-semibold"
        [attr.aria-selected]="option.value === value()"
        [attr.data-active]="index === activeIndex()"
        (mousedown)="$event.preventDefault()"
        (mousemove)="activeIndex.set(index)"
        (click)="choose(index)">
        <ng-container [ngTemplateOutlet]="badge" [ngTemplateOutletContext]="{ $implicit: option }" />
        <span class="min-w-0 flex-1 truncate">{{ option.label }}</span>
        @if (option.value === value()) {
        <svg lucideCheck class="size-4 shrink-0 text-primary-text" aria-hidden="true"></svg>
        }
      </div>
      }
    </div>

    <ng-template #badge let-option>
      @if (option.picture !== undefined) {
      <isumi-avatar size="sm" [src]="option.picture" [name]="option.label" aria-hidden="true" />
      } @else {
      <span
        class="grid size-7 shrink-0 place-items-center rounded-full bg-secondary"
        [style.background-color]="tint(option.color)"
        [style.color]="ink(option.color)"
        aria-hidden="true">
        @if (option.logo && !failedLogos().has(option.value)) {
        <img [src]="option.logo" alt="" class="size-4 object-contain" (error)="markLogoFailed(option.value)">
        } @else if (option.icon) {
        <svg [lucideIcon]="option.icon" class="size-4"></svg>
        }
      </span>
      }
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiChoiceSelectComponent implements OnDestroy {
  readonly options = input.required<readonly IsumiChoiceOption[]>();
  readonly label = input.required<string>();
  readonly ariaLabel = input<string>("");
  readonly disabled = input(false);
  readonly value = model<string>("");

  readonly panelId = `isumi-choice-select-${nextChoiceSelectId++}`;
  readonly isOpen = signal(false);
  readonly activeIndex = signal(-1);
  readonly failedLogos = signal<ReadonlySet<string>>(new Set());
  readonly selected = computed(() => this.options().find((option) => option.value === this.value()) ?? null);

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>("trigger");
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel");

  private readonly closeOnOutsidePointer = (event: Event): void => {
    const target = event.target as Node;
    if (!this.panel().nativeElement.contains(target) && !this.trigger().nativeElement.contains(target)) {
      this.close();
    }
  };

  private readonly closeOnViewportChange = (event: Event): void => {
    if (event.type === "scroll" && this.panel().nativeElement.contains(event.target as Node)) {
      return;
    }

    this.close();
  };

  ngOnDestroy(): void {
    this.removeGlobalListeners();
  }

  tint(color?: string): string | null {
    return color ? `color-mix(in oklab, ${color} 20%, transparent)` : null;
  }

  ink(color?: string): string | null {
    return color ? `color-mix(in oklab, ${color} 40%, var(--foreground))` : null;
  }

  markLogoFailed(id: string): void {
    this.failedLogos.update((failed) => new Set(failed).add(id));
  }

  toggle(): void {
    this.isOpen() ? this.close() : this.open();
  }

  onKeydown(event: KeyboardEvent): void {
    if (!this.isOpen()) {
      if (["ArrowDown", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        this.open();
      }
      return;
    }

    const last = this.options().length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        this.setActive(Math.min(last, this.activeIndex() + 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        this.setActive(Math.max(0, this.activeIndex() - 1));
        break;
      case "Home":
        event.preventDefault();
        this.setActive(0);
        break;
      case "End":
        event.preventDefault();
        this.setActive(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        this.choose(this.activeIndex());
        break;
      case "Escape":
        // Não deixa o Escape fechar o modal que contém o campo.
        event.preventDefault();
        event.stopPropagation();
        this.close();
        break;
      case "Tab":
        this.close(false);
        break;
    }
  }

  choose(index: number): void {
    const option = this.options()[index];
    if (option) {
      this.value.set(option.value);
    }

    this.close();
  }

  close(refocus = true): void {
    if (!this.isOpen()) {
      return;
    }

    this.panel().nativeElement.hidePopover();
    this.isOpen.set(false);
    this.removeGlobalListeners();

    if (refocus) {
      this.trigger().nativeElement.focus();
    }
  }

  private open(): void {
    if (this.disabled()) {
      return;
    }

    const panel = this.panel().nativeElement;
    this.isOpen.set(true);
    panel.showPopover();
    positionPopover(panel, this.trigger().nativeElement);
    this.setActive(Math.max(0, this.options().findIndex((option) => option.value === this.value())));

    document.addEventListener("pointerdown", this.closeOnOutsidePointer, true);
    window.addEventListener("scroll", this.closeOnViewportChange, true);
    window.addEventListener("resize", this.closeOnViewportChange);
  }

  private setActive(index: number): void {
    this.activeIndex.set(index);
    this.panel().nativeElement.children[index]?.scrollIntoView({ block: "nearest" });
  }

  private removeGlobalListeners(): void {
    document.removeEventListener("pointerdown", this.closeOnOutsidePointer, true);
    window.removeEventListener("scroll", this.closeOnViewportChange, true);
    window.removeEventListener("resize", this.closeOnViewportChange);
  }
}
