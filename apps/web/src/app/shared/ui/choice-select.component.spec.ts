import { Component, signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { IsumiChoiceOption } from "./choice-chips.component";
import { IsumiChoiceSelectComponent } from "./choice-select.component";

@Component({
  standalone: true,
  imports: [IsumiChoiceSelectComponent],
  template: `<isumi-choice-select label="Categoria" [options]="options" [(value)]="value" />`
})
class HostComponent {
  readonly options: IsumiChoiceOption[] = [
    { value: "mercado", label: "Mercado", color: "#10b981" },
    { value: "lazer", label: "Lazer", color: "#ec4899" }
  ];
  readonly value = signal("mercado");
}

describe("IsumiChoiceSelectComponent", () => {
  let fixture: ComponentFixture<HostComponent>;
  let trigger: HTMLButtonElement;

  const listbox = () => fixture.nativeElement.querySelector("[role='listbox']") as HTMLElement;
  const isListOpen = () => listbox().matches(":popover-open");

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    trigger = fixture.debugElement.query(By.css("button")).nativeElement;
  });

  it("shows the selected option in the trigger and keeps the list closed", () => {
    expect(trigger.textContent).toContain("Mercado");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(isListOpen()).toBeFalse();
  });

  it("opens the list, marks the selected option and updates the value on click", () => {
    trigger.click();
    fixture.detectChanges();

    const items = Array.from(listbox().querySelectorAll("[role='option']")) as HTMLElement[];
    expect(isListOpen()).toBeTrue();
    expect(items.map((item) => item.textContent?.trim())).toEqual(["Mercado", "Lazer"]);
    expect(items[0].getAttribute("aria-selected")).toBe("true");

    items[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBe("lazer");
    expect(trigger.textContent).toContain("Lazer");
    expect(isListOpen()).toBeFalse();
  });

  it("navigates with the keyboard and closes on Escape without propagating it", () => {
    const escapes: string[] = [];
    document.addEventListener("keydown", (event) => escapes.push(event.key), { once: true });

    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(isListOpen()).toBeTrue();

    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe("lazer");

    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(isListOpen()).toBeTrue();
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(isListOpen()).toBeFalse();
    expect(escapes).not.toContain("Escape");
  });
});
