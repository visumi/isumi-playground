import { Component } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { IsumiButtonComponent } from "./button.component";
import { IsumiEmptyStateComponent } from "./empty-state.component";
import { IsumiInputDirective } from "./input.directive";
import { IsumiSelectDirective } from "./select.directive";
import { IsumiTabComponent } from "./tab.component";
import { IsumiTagComponent } from "./tag.component";
import { IsumiTooltipComponent } from "./tooltip.component";

@Component({
  standalone: true,
  imports: [IsumiButtonComponent, IsumiEmptyStateComponent, IsumiInputDirective, IsumiSelectDirective, IsumiTabComponent, IsumiTagComponent, IsumiTooltipComponent],
  template: `
    <isumi-button variant="secondary" size="sm" disabled>
      <span icon data-testid="icon"></span>
      Atualizar
    </isumi-button>
    <isumi-button loading>Salvar</isumi-button>
    <isumi-button iconOnly ariaLabel="Sair">
      <span icon data-testid="logout-icon"></span>
      Sair
    </isumi-button>
    <isumi-button variant="ghost-destructive">Remover</isumi-button>
    <isumi-button variant="destructive">Excluir</isumi-button>
    <div role="tablist">
      <isumi-tab selected fullWidth>Pendentes</isumi-tab>
      <isumi-tab fullWidth>Roteiro</isumi-tab>
    </div>
    <input isumiInput name="title" maxlength="120" autocomplete="off" placeholder="Titulo">
    <textarea isumiInput rows="4"></textarea>
    <select isumiSelect name="kind">
      <option value="one">Um</option>
      <option value="two">Dois</option>
    </select>
    <isumi-empty-state title="Nada aqui" description="Crie um item.">
      <span icon data-testid="empty-icon"></span>
    </isumi-empty-state>
    <isumi-tag tone="primary">
      <span icon data-testid="tag-icon"></span>
      Junho 2026
    </isumi-tag>
    <isumi-tag tone="emerald" size="small">
      <span icon data-testid="small-tag-icon"></span>
      Ativo
    </isumi-tag>
    <isumi-tooltip label="Texto simples">
      <button type="button" data-testid="simple-tooltip-trigger">Ação</button>
    </isumi-tooltip>
    <isumi-tooltip>
      <button type="button" data-testid="custom-tooltip-trigger">Adicionar gasto</button>
      <span tooltip data-testid="custom-tooltip-content">
        <span>Atalho</span>
        <kbd>Alt</kbd>
        <span>+</span>
        <kbd>N</kbd>
      </span>
    </isumi-tooltip>
  `
})
class UiSpecHostComponent {}

describe("shared ui", () => {
  let fixture: ComponentFixture<UiSpecHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UiSpecHostComponent]
    });

    fixture = TestBed.createComponent(UiSpecHostComponent);
    fixture.detectChanges();
  });

  it("applies button variant and size classes while preserving native disabled state", () => {
    const button = fixture.debugElement.query(By.css("button")).nativeElement as HTMLButtonElement;

    expect(button.disabled).toBeTrue();
    expect(button.classList).toContain("bg-secondary");
    expect(button.classList).toContain("text-primary-text");
    expect(button.classList).toContain("min-h-9");
    expect(button.classList).toContain("disabled:cursor-not-allowed");
    expect(button.classList).toContain("disabled:opacity-40");
  });

  it("shows a loading state and hides projected icons while busy", () => {
    const buttons = fixture.debugElement.queryAll(By.css("button"));
    const loadingButton = buttons[1].nativeElement as HTMLButtonElement;

    expect(loadingButton.disabled).toBeTrue();
    expect(loadingButton.getAttribute("aria-busy")).toBe("true");
    expect(loadingButton.querySelector(".animate-spin")).not.toBeNull();
    expect(loadingButton.querySelector("[data-testid='icon']")).toBeNull();
  });

  it("supports icon-only buttons with accessible labels", () => {
    const buttons = fixture.debugElement.queryAll(By.css("button"));
    const iconButton = buttons[2].nativeElement as HTMLButtonElement;

    expect(iconButton.getAttribute("aria-label")).toBe("Sair");
    expect(iconButton.textContent?.trim()).toBe("");
    expect(iconButton.classList).toContain("size-11");
    expect(iconButton.querySelector("[data-testid='logout-icon']")).not.toBeNull();
  });

  it("supports ghost destructive buttons", () => {
    const buttons = fixture.debugElement.queryAll(By.css("button"));
    const button = buttons[3].nativeElement as HTMLButtonElement;

    expect(button.classList).toContain("bg-transparent");
    expect(button.classList).toContain("enabled:hover:bg-destructive-fill");
    expect(button.classList).toContain("enabled:hover:text-destructive-foreground");
  });

  it("supports filled destructive buttons with consistent foreground color", () => {
    const buttons = fixture.debugElement.queryAll(By.css("button"));
    const button = buttons[4].nativeElement as HTMLButtonElement;

    expect(button.classList).toContain("bg-destructive-fill");
    expect(button.classList).toContain("text-destructive-foreground");
    expect(button.classList).toContain("enabled:hover:brightness-110");
  });

  it("distinguishes selected tabs with accessible state and a quiet active treatment", () => {
    const tabs = fixture.debugElement.queryAll(By.css("[role='tab']"));
    const selectedTab = tabs[0].nativeElement as HTMLButtonElement;
    const idleTab = tabs[1].nativeElement as HTMLButtonElement;

    expect(selectedTab.getAttribute("aria-selected")).toBe("true");
    expect(selectedTab.tabIndex).toBe(0);
    expect(selectedTab.classList).toContain("bg-card");
    expect(selectedTab.className).toContain("transition-[background-color,color,box-shadow]");
    expect(idleTab.className).not.toContain("shadow-");
    expect(idleTab.getAttribute("aria-selected")).toBe("false");
    expect(idleTab.tabIndex).toBe(-1);
    expect(idleTab.classList).toContain("bg-transparent");
    expect(idleTab.classList).toContain("hover:text-foreground");
  });

  it("styles native inputs without removing their HTML attributes", () => {
    const input = fixture.debugElement.query(By.css("input")).nativeElement as HTMLInputElement;
    const textarea = fixture.debugElement.query(By.css("textarea")).nativeElement as HTMLTextAreaElement;

    expect(input.maxLength).toBe(120);
    expect(input.autocomplete).toBe("off");
    expect(input.classList).toContain("border-transparent");
    expect(input.classList).toContain("focus-visible:ring-4");
    expect(textarea.rows).toBe(4);
    expect(textarea.classList).toContain("resize-y");
  });

  it("styles native selects without replacing the native control", () => {
    const select = fixture.debugElement.query(By.css("select")).nativeElement as HTMLSelectElement;

    expect(select.name).toBe("kind");
    expect(select.options.length).toBe(2);
    expect(select.classList).toContain("border-transparent");
    expect(select.classList).toContain("focus-visible:ring-4");
  });

  it("opens a custom listbox, selects an option with change event and closes on Escape", () => {
    const select = fixture.debugElement.query(By.css("select")).nativeElement as HTMLSelectElement;
    const changes: string[] = [];
    select.addEventListener("change", () => changes.push(select.value));

    select.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }));
    const listbox = document.body.querySelector("[role='listbox']") as HTMLElement;
    const items = Array.from(listbox.querySelectorAll("[role='option']")) as HTMLElement[];

    expect(items.map((item) => item.textContent?.trim())).toEqual(["Um", "Dois"]);
    expect(items[0].getAttribute("aria-selected")).toBe("true");

    items[1].click();
    expect(select.value).toBe("two");
    expect(changes).toEqual(["two"]);
    expect(document.body.querySelector("[role='listbox']")).toBeNull();

    select.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    expect(document.body.querySelector("[role='listbox']")).not.toBeNull();
    select.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(document.body.querySelector("[role='listbox']")).toBeNull();
  });

  it("projects custom empty state icons above the text", () => {
    const emptyState = fixture.debugElement.query(By.css("isumi-empty-state")).nativeElement as HTMLElement;

    expect(emptyState.querySelector("[data-testid='empty-icon']")).not.toBeNull();
    expect(emptyState.textContent).toContain("Nada aqui");
  });

  it("supports icons inside tags without losing the label", () => {
    const tag = fixture.debugElement.query(By.css("isumi-tag")).nativeElement as HTMLElement;

    expect(tag.querySelector("[data-testid='tag-icon']")).not.toBeNull();
    expect(tag.textContent).toContain("Junho 2026");
    expect(tag.classList).toContain("gap-1.5");
    expect(tag.classList).toContain("[&_[icon]]:size-3.5");
  });

  it("supports small tags without changing the default size", () => {
    const tags = fixture.debugElement.queryAll(By.css("isumi-tag"));
    const defaultTag = tags[0].nativeElement as HTMLElement;
    const smallTag = tags[1].nativeElement as HTMLElement;

    expect(defaultTag.classList).toContain("px-2.5");
    expect(defaultTag.classList).toContain("[&_[icon]]:size-3.5");
    expect(smallTag.classList).toContain("px-2");
    expect(smallTag.classList).toContain("text-caption");
    expect(smallTag.classList).toContain("[&_[icon]]:size-3");
    expect(smallTag.textContent).toContain("Ativo");
  });

  it("supports simple and custom tooltip content", () => {
    const tooltipHosts = fixture.debugElement.queryAll(By.css("isumi-tooltip"));
    const simpleTooltip = tooltipHosts[0].nativeElement as HTMLElement;
    const customTooltip = tooltipHosts[1].nativeElement as HTMLElement;

    expect(simpleTooltip.querySelector("[role='tooltip']")?.textContent).toContain("Texto simples");
    expect(simpleTooltip.querySelector("[data-testid='simple-tooltip-trigger']")).not.toBeNull();
    expect(customTooltip.querySelector("[role='tooltip']")?.textContent).toContain("Alt");
    expect(customTooltip.querySelector("[role='tooltip']")?.querySelector("[data-testid='custom-tooltip-content']")).not.toBeNull();
    expect(customTooltip.querySelector("[data-testid='custom-tooltip-trigger']")).not.toBeNull();
  });
});
