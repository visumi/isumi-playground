import { signal } from "@angular/core";

import { tween } from "./tween";

describe("tween", () => {
  it("chega exatamente ao alvo, subindo ou descendo", () => {
    spyOn(window, "matchMedia").and.returnValue({ matches: false } as MediaQueryList);
    spyOn(window, "requestAnimationFrame").and.callFake((step) => {
      step(performance.now() + 2000);
      return 1;
    });
    const shown = signal(0);

    tween(shown, 12345, 1000, 3);
    expect(shown()).toBe(12345);

    tween(shown, -500, 1000, 3);
    expect(shown()).toBe(-500);
  });
});
