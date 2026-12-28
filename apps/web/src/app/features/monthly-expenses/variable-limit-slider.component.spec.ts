import { TestBed } from "@angular/core/testing";
import { VariableLimitSliderComponent } from "./variable-limit-slider.component";

describe("VariableLimitSliderComponent", () => {
  function setup(intro = false) {
    const fixture = TestBed.createComponent(VariableLimitSliderComponent);
    for (const [name, value] of Object.entries({ cents: 600_000, savedCents: 600_000, incomeCents: 1_000_000, fixedCents: 200_000, intro })) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    return {
      fixture,
      component: fixture.componentInstance,
      field: element.querySelector<HTMLInputElement>("input[name=variableLimit]")!,
      range: element.querySelector<HTMLInputElement>("input[type=range]")!
    };
  }

  it("snaps to the leftover only while dragging", () => {
    const { component, range } = setup();
    const slide = (value: string) => {
      range.value = value;
      range.dispatchEvent(new Event("input"));
    };

    slide("785000");
    expect(component.cents()).toBe(785_000);

    range.dispatchEvent(new PointerEvent("pointerdown"));
    slide("815000");
    expect(component.cents()).toBe(800_000);
    slide("850000");
    expect(component.cents()).toBe(850_000);
  });

  it("fills the ruler from zero when it first appears", () => {
    const frames: FrameRequestCallback[] = [];
    spyOn(window, "requestAnimationFrame").and.callFake((frame) => frames.push(frame));
    const { fixture, range } = setup(true);
    const ruler = range.parentElement!;

    expect(ruler.style.getPropertyValue("--p")).toBe("0");

    // O agendador do Angular também usa rAF, então roda todos os quadros pedidos.
    frames.forEach((frame) => frame(performance.now() + 1_000));
    fixture.detectChanges();

    expect(ruler.style.getPropertyValue("--p")).toBe("0.6");
  });

  it("keeps the typed value and the slider in sync", () => {
    const { fixture, component, field, range } = setup();
    expect(field.value).toBe("6.000,00");
    expect(range.max).toBe("1000000");

    field.value = "12.000,00";
    field.dispatchEvent(new Event("input"));
    fixture.detectChanges();

    expect(component.cents()).toBe(1_200_000);
    expect(range.value).toBe("1200000");
    expect(range.max).toBe("1200000");

    range.value = "100000";
    range.dispatchEvent(new Event("input"));
    fixture.detectChanges();

    expect(field.value).toBe("1.000,00");
    expect(range.max).toBe("1200000");
  });
});
