import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { LucideChevronRight, LucideReceiptText, LucideRoute } from "@lucide/angular";
import { catchError, of, switchMap } from "rxjs";
import { ExpensesService } from "../../core/api/expenses.service";
import { MonthlyExpensesService } from "../../core/api/monthly-expenses.service";
import { TripsService } from "../../core/api/trips.service";
import { AuthService } from "../../core/auth/auth.service";
import { IsumiAvatarGroupComponent, IsumiPageHeaderComponent, IsumiTagComponent } from "../../shared/ui";
import { formatBrl } from "../../shared/utils/money";
import { MONTH_NAMES } from "../monthly-expenses/monthly-expense-modals";
import { upcomingTrips } from "./upcoming-trips";

const VISIBLE_ROWS = 3;

@Component({
  selector: "isumi-dashboard",
  standalone: true,
  imports: [
    DatePipe,
    IsumiAvatarGroupComponent,
    IsumiPageHeaderComponent,
    IsumiTagComponent,
    LucideChevronRight,
    LucideReceiptText,
    LucideRoute,
    RouterLink
  ],
  templateUrl: "./dashboard.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent {
  readonly auth = inject(AuthService);
  private readonly monthlyApi = inject(MonthlyExpensesService);
  private readonly now = new Date();

  readonly money = formatBrl;
  readonly monthLabel = `${MONTH_NAMES[this.now.getMonth()]} ${this.now.getFullYear()}`;

  // Nos três: undefined = carregando, null = falhou.
  readonly budget = toSignal(this.monthlyApi.listMonths().pipe(
    switchMap((months) => {
      const current = months.find((month) => month.year === this.now.getFullYear() && month.month === this.now.getMonth() + 1);
      return current ? this.monthlyApi.getMonth(current.id) : of("none" as const);
    }),
    catchError(() => of(null))
  ));
  private readonly allTrips = toSignal(inject(TripsService).list().pipe(catchError(() => of(null))));
  private readonly allRooms = toSignal(inject(ExpensesService).listRooms().pipe(catchError(() => of(null))));

  readonly trips = computed(() => {
    const trips = this.allTrips();
    return trips && upcomingTrips(trips, this.now).slice(0, VISIBLE_ROWS);
  });
  readonly rooms = computed(() => this.allRooms()?.slice(0, VISIBLE_ROWS) ?? this.allRooms());

  readonly limitBands = [
    { track: "bg-success/20", fill: "bg-success", text: "text-success" },
    { track: "bg-warning/20", fill: "bg-warning", text: "text-warning" },
    { track: "bg-orange-500/20", fill: "bg-orange-500", text: "text-orange-400" },
    { track: "bg-destructive/20", fill: "bg-destructive", text: "text-destructive" }
  ];
  readonly limitProgress = computed(() => {
    const budget = this.budget();
    if (!budget || budget === "none" || budget.summary.variableLimitCents <= 0) {
      return 0;
    }

    return Math.min(100, Math.round((budget.summary.variableSpentCents / budget.summary.variableLimitCents) * 100));
  });
  readonly limitStatus = computed(() => this.limitBands[Math.min(3, Math.floor(this.limitProgress() / 25))]);

  segmentFill(index: number): number {
    return Math.min(100, Math.max(0, (this.limitProgress() - index * 25) * 4));
  }
}
