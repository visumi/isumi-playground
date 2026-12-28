import { TestBed } from "@angular/core/testing";
import { of, throwError } from "rxjs";
import { MonthlyExpensesService } from "../../core/api/monthly-expenses.service";
import { MonthlyExpenseDetail } from "../../core/api/api.types";
import { MonthlyExpensesComponent } from "./monthly-expenses.component";

describe("MonthlyExpensesComponent autosave do limite variável", () => {
  const detail = (id: string) => ({
    month: { id, variableLimitCents: 0 },
    summary: { incomeCents: 0, fixedTotalCents: 0, variableSpentCents: 0, variableLimitCents: 0, monthTotalCents: 0 },
    categories: [],
    paymentMethods: [],
    items: []
  }) as unknown as MonthlyExpenseDetail;

  beforeEach(() => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(2026, 0, 1));
  });

  afterEach(() => jasmine.clock().uninstall());

  function setup(api: jasmine.SpyObj<MonthlyExpensesService>) {
    TestBed.configureTestingModule({ providers: [{ provide: MonthlyExpensesService, useValue: api }] });
    const component = TestBed.runInInjectionContext(() => new MonthlyExpensesComponent());
    component.detail.set(detail("jan"));
    return component;
  }

  it("shows the new limit before saving and reverts it when the save fails", () => {
    const api = jasmine.createSpyObj<MonthlyExpensesService>("MonthlyExpensesService", ["updateMonth"]);
    api.updateMonth.and.returnValue(throwError(() => new Error("offline")));
    const component = setup(api);

    component.onVariableLimitInput(500);
    expect(component.detail()?.summary.variableLimitCents).toBe(500);
    expect(component.detail()?.summary.unallocatedCents).toBe(-500);

    jasmine.clock().tick(800);

    expect(component.detail()?.summary.variableLimitCents).toBe(0);
    expect(component.variableLimitCents()).toBe(0);
  });

  it("saves only the last value of each month, even after switching months", () => {
    const api = jasmine.createSpyObj<MonthlyExpensesService>("MonthlyExpensesService", ["updateMonth"]);
    api.updateMonth.and.returnValue(of(detail("ignored")));
    const component = setup(api);

    component.onVariableLimitInput(100);
    component.onVariableLimitInput(200);
    component.detail.set(detail("fev"));
    component.onVariableLimitInput(300);
    expect(api.updateMonth).not.toHaveBeenCalled();

    jasmine.clock().tick(800);

    expect(api.updateMonth.calls.allArgs()).toEqual([
      ["jan", { variableLimitCents: 200 }],
      ["fev", { variableLimitCents: 300 }]
    ]);
    expect(component.detail()?.summary.variableLimitCents).toBe(300);
  });
});
