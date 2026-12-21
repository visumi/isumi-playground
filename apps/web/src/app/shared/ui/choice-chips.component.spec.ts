import { Component, signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { IsumiChoiceChipsComponent, IsumiChoiceOption } from "./choice-chips.component";

@Component({
  standalone: true,
  imports: [IsumiChoiceChipsComponent],
  template: `<isumi-choice-chips label="Categoria" [options]="options" [(value)]="value" />`
})
class HostComponent {
  readonly options: IsumiChoiceOption[] = [
    { value: "mercado", label: "Mercado", color: "#10b981" },
    { value: "lazer", label: "Lazer", color: "#ec4899" }
  ];
  readonly value = signal("mercado");
}

describe("IsumiChoiceChipsComponent", () => {
  let fixture: ComponentFixture<HostComponent>;

  const radios = () => Array.from(fixture.nativeElement.querySelectorAll("input[type='radio']")) as HTMLInputElement[];

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it("renders one labelled radio per option and checks the current value", () => {
    expect(radios().length).toBe(2);
    expect(fixture.nativeElement.querySelector("[role='radiogroup']").getAttribute("aria-labelledby")).toBeTruthy();
    expect(radios().map((radio) => radio.checked)).toEqual([true, false]);
    expect(fixture.nativeElement.textContent).toContain("Lazer");
  });

  it("updates the bound value when another chip is chosen", () => {
    radios()[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBe("lazer");
    expect(radios().map((radio) => radio.checked)).toEqual([false, true]);
  });

  it("exposes each option color as a custom property for the selected highlight", () => {
    const label = fixture.nativeElement.querySelector("label") as HTMLElement;

    expect(label.style.getPropertyValue("--chip")).toBe("#10b981");
  });
});
