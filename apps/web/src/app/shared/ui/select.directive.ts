import { Directive, ElementRef, HostListener, Input, OnChanges, OnDestroy, OnInit, Renderer2, inject } from "@angular/core";
import { splitClasses } from "./class-list";
import { positionPopover } from "./popover-position";

export type IsumiSelectSize = "sm" | "md";

const BASE_CLASSES = "w-full cursor-pointer appearance-none rounded-md border border-transparent bg-secondary pr-10 text-foreground transition-[background-color,border-color,box-shadow] duration-150 focus-visible:border-primary-text/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-text/20 disabled:cursor-not-allowed disabled:opacity-60";

const SIZE_CLASSES: Record<IsumiSelectSize, string> = {
  sm: "min-h-9 px-3 py-2 text-sm",
  md: "min-h-11 px-3.5 py-2"
};

const PANEL_CLASSES = "m-0 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-card p-1.5 text-sm text-foreground shadow-[0_16px_40px_-12px_rgb(28_28_30/0.5)]";
const ITEM_CLASSES = "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 data-[active=true]:bg-secondary aria-selected:font-medium aria-disabled:cursor-not-allowed aria-disabled:opacity-50";
const CHECK_ICON = "<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' class='shrink-0 text-primary-text'><path d='M20 6 9 17l-5-5'/></svg>";

let nextPanelId = 0;

/**
 * Mantém o <select> nativo (formulários, ngModel, valor) e troca só a lista aberta
 * por um painel próprio. Usa o popover da plataforma para ficar acima de modais.
 */
@Directive({
  selector: "select[isumiSelect]",
  standalone: true
})
export class IsumiSelectDirective implements OnChanges, OnInit, OnDestroy {
  private readonly element = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private appliedClasses: string[] = [];
  private panel: HTMLElement | null = null;
  private activeIndex = -1;

  @Input() size: IsumiSelectSize = "md";

  private readonly closeOnOutsidePointer = (event: Event): void => {
    const target = event.target as Node;
    if (!this.panel?.contains(target) && !this.element.nativeElement.contains(target)) {
      this.close();
    }
  };

  private readonly closeOnViewportChange = (event: Event): void => {
    if (event.type === "scroll" && this.panel?.contains(event.target as Node)) {
      return;
    }

    this.close();
  };

  ngOnInit(): void {
    this.syncClasses();
  }

  ngOnChanges(): void {
    this.syncClasses();
  }

  ngOnDestroy(): void {
    this.close(false);
  }

  @HostListener("mousedown", ["$event"])
  onMouseDown(event: MouseEvent): void {
    if (event.button !== 0 || this.element.nativeElement.disabled) {
      return;
    }

    // Impede a lista nativa de abrir.
    event.preventDefault();
    this.element.nativeElement.focus();
    this.panel ? this.close() : this.open();
  }

  @HostListener("keydown", ["$event"])
  onKeydown(event: KeyboardEvent): void {
    if (this.panel) {
      this.onOpenKeydown(event);
    } else if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key) && !this.element.nativeElement.disabled) {
      event.preventDefault();
      this.open();
    }
  }

  @HostListener("blur")
  onBlur(): void {
    this.close(false);
  }

  private onOpenKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        this.setActive(this.step(1));
        break;
      case "ArrowUp":
        event.preventDefault();
        this.setActive(this.step(-1));
        break;
      case "Home":
        event.preventDefault();
        this.setActive(this.step(1, -1));
        break;
      case "End":
        event.preventDefault();
        this.setActive(this.step(-1, this.element.nativeElement.options.length));
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        this.choose(this.activeIndex);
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

  /** Próxima opção habilitada a partir de `from` na direção `direction`; mantém a atual se não houver. */
  private step(direction: 1 | -1, from = this.activeIndex): number {
    const options = this.element.nativeElement.options;
    for (let index = from + direction; index >= 0 && index < options.length; index += direction) {
      if (!options[index].disabled) {
        return index;
      }
    }

    return this.activeIndex;
  }

  private open(): void {
    const select = this.element.nativeElement;
    const panel = document.createElement("div");
    panel.id = `isumi-select-${nextPanelId++}`;
    panel.className = PANEL_CLASSES;
    panel.setAttribute("popover", "manual");
    panel.setAttribute("role", "listbox");

    Array.from(select.options).forEach((option, index) => {
      const item = document.createElement("div");
      item.className = ITEM_CLASSES;
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(index === select.selectedIndex));
      if (option.disabled) {
        item.setAttribute("aria-disabled", "true");
      }

      const label = document.createElement("span");
      label.className = "min-w-0 truncate";
      label.textContent = option.textContent?.trim() ?? "";
      item.append(label);

      if (index === select.selectedIndex) {
        item.insertAdjacentHTML("beforeend", CHECK_ICON);
      }

      item.addEventListener("mousedown", (event) => event.preventDefault());
      item.addEventListener("mousemove", () => !option.disabled && this.setActive(index));
      item.addEventListener("click", () => this.choose(index));
      panel.append(item);
    });

    document.body.append(panel);
    this.panel = panel;
    panel.showPopover();
    positionPopover(panel, select);
    this.setActive(select.selectedIndex >= 0 ? select.selectedIndex : this.step(1, -1));

    select.setAttribute("aria-expanded", "true");
    select.setAttribute("aria-controls", panel.id);
    document.addEventListener("pointerdown", this.closeOnOutsidePointer, true);
    window.addEventListener("scroll", this.closeOnViewportChange, true);
    window.addEventListener("resize", this.closeOnViewportChange);
  }

  private setActive(index: number): void {
    if (!this.panel || index < 0) {
      return;
    }

    this.activeIndex = index;
    Array.from(this.panel.children).forEach((item, itemIndex) => {
      item.setAttribute("data-active", String(itemIndex === index));
    });
    this.panel.children[index]?.scrollIntoView({ block: "nearest" });
  }

  private choose(index: number): void {
    const select = this.element.nativeElement;
    if (index < 0 || select.options[index]?.disabled) {
      return;
    }

    select.selectedIndex = index;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
    this.close();
  }

  private close(refocus = true): void {
    if (!this.panel) {
      return;
    }

    this.panel.hidePopover();
    this.panel.remove();
    this.panel = null;
    document.removeEventListener("pointerdown", this.closeOnOutsidePointer, true);
    window.removeEventListener("scroll", this.closeOnViewportChange, true);
    window.removeEventListener("resize", this.closeOnViewportChange);
    this.element.nativeElement.setAttribute("aria-expanded", "false");

    if (refocus) {
      this.element.nativeElement.focus();
    }
  }

  private syncClasses(): void {
    for (const className of this.appliedClasses) {
      this.renderer.removeClass(this.element.nativeElement, className);
    }

    this.appliedClasses = splitClasses(`${BASE_CLASSES} ${SIZE_CLASSES[this.size]}`);
    this.renderer.setStyle(this.element.nativeElement, "background-image", "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238e8e93' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")");
    this.renderer.setStyle(this.element.nativeElement, "background-position", "right 0.75rem center");
    this.renderer.setStyle(this.element.nativeElement, "background-repeat", "no-repeat");
    this.renderer.setStyle(this.element.nativeElement, "background-size", "1rem");

    for (const className of this.appliedClasses) {
      this.renderer.addClass(this.element.nativeElement, className);
    }
  }
}
