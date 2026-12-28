import { ChangeDetectionStrategy, Component, ElementRef, OnInit, afterNextRender, computed, inject, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  LucideBlocks,
  LucideBrickWall,
  LucideCircleDollarSign,
  LucideCopy,
  LucideGoal,
  LucideKeyRound,
  LucideLink,
  LucideMinus,
  LucidePiggyBank,
  LucidePlus,
  LucideReceiptText,
  LucideRefreshCw,
  LucideRepeat,
  LucideTrash2,
  LucideTrendingDown,
  LucideTrendingUp,
  LucideCalendar,
  LucideX,
  type LucideIconInput
} from "@lucide/angular";
import { finalize } from "rxjs";
import { MonthlyExpensesService } from "../../core/api/monthly-expenses.service";
import { MonthlyExpenseCatalogItem, MonthlyExpenseIngestTokenStatus, MonthlyExpenseItem, MonthlyExpenseType, UpsertMonthlyExpenseItemRequest } from "../../core/api/api.types";
import { IsumiButtonComponent, IsumiChoiceOption, IsumiChoiceChipsComponent, IsumiChoiceSelectComponent, IsumiClipboardService, IsumiInputDirective, IsumiTagComponent, IsumiTagTone, IsumiToastService, injectIsumiModalData, injectIsumiModalRef } from "../../shared/ui";
import { maskMoney, parseMoneyCents } from "../../shared/utils/money";
import { categoryIcon, paymentIcon, PAYMENT_LOGOS } from "./catalog-icons";

export interface MonthlyExpenseItemModalData {
  item?: MonthlyExpenseItem;
  initialDescription?: string;
  initialTotalCents?: number;
  activeCategories: MonthlyExpenseCatalogItem[];
  activePaymentMethods: MonthlyExpenseCatalogItem[];
}

export interface MonthlyExpenseShortcutModalData {
  endpointUrl: string;
}

export const MONTH_NAMES = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ"
];

export const TYPE_LABELS: Record<MonthlyExpenseType, string> = {
  FIXO: "Fixo",
  VARIAVEL: "Variável",
  RESERVA: "Reserva",
  ENTRADA: "Entrada",
  ENTRADA_FIXA: "Entrada fixa"
};

export const TYPE_TAG_TONES: Record<MonthlyExpenseType, IsumiTagTone> = {
  FIXO: "rose",
  VARIAVEL: "indigo",
  RESERVA: "cyan",
  ENTRADA: "emerald",
  ENTRADA_FIXA: "emerald"
};

export function isIncomeType(type: MonthlyExpenseType): boolean {
  return type === "ENTRADA" || type === "ENTRADA_FIXA";
}

export interface CatalogPaletteOption {
  tone: IsumiTagTone;
  label: string;
  color: string;
  swatchClass: string;
}

export const CATALOG_PALETTE: CatalogPaletteOption[] = [
  { tone: "slate", label: "Ardósia", color: "#64748b", swatchClass: "bg-muted-foreground" },
  { tone: "red", label: "Vermelho", color: "#ef4444", swatchClass: "bg-red-500" },
  { tone: "rose", label: "Rosa fechado", color: "#f43f5e", swatchClass: "bg-rose-500" },
  { tone: "amber", label: "Âmbar", color: "#f59e0b", swatchClass: "bg-amber-500" },
  { tone: "emerald", label: "Esmeralda", color: "#10b981", swatchClass: "bg-emerald-500" },
  { tone: "blue", label: "Azul", color: "#3b82f6", swatchClass: "bg-blue-500" },
  { tone: "indigo", label: "Índigo", color: "#6366f1", swatchClass: "bg-indigo-500" },
  { tone: "violet", label: "Violeta", color: "#8b5cf6", swatchClass: "bg-violet-500" },
  { tone: "pink", label: "Pink", color: "#ec4899", swatchClass: "bg-pink-500" },
  { tone: "cyan", label: "Ciano", color: "#06b6d4", swatchClass: "bg-cyan-500" }
];

@Component({
  selector: "isumi-monthly-expense-shortcut-modal",
  standalone: true,
  imports: [
    IsumiButtonComponent,
    IsumiInputDirective,
    IsumiTagComponent,
    LucideCopy,
    LucideKeyRound,
    LucideLink,
    LucideRefreshCw,
    LucideBlocks,
    LucideTrash2,
    LucideX
  ],
  template: `
    <div class="flex max-h-[calc(min(720px,calc(100dvh-32px))-40px)] min-h-0 flex-col gap-3 overflow-hidden max-sm:max-h-[calc(100dvh-112px)]">
      <header class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="m-0 inline-flex items-center gap-2 text-xl font-semibold leading-6">
            <span class="grid size-8 place-items-center rounded-md bg-primary/15 text-on-primary">
              <svg lucideBlocks class="size-4" aria-hidden="true"></svg>
            </span>
            Integração com atalhos
          </h2>
          <p class="m-0 mt-1 text-sm text-muted-foreground">Gere a configuração para o atalho da Wallet.</p>
        </div>
        <isumi-button class="max-sm:hidden" variant="ghost" size="sm" iconOnly ariaLabel="Fechar modal" (click)="modalRef.close()">
          <svg icon lucideX class="size-4" aria-hidden="true"></svg>
          Fechar
        </isumi-button>
      </header>

      <section class="grid gap-2 rounded-lg bg-secondary/55 p-2.5">
        <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2.5">
          <div class="grid min-w-0 gap-1">
            <strong class="inline-flex min-w-0 items-center gap-2">
              <svg lucideKeyRound class="size-4 shrink-0 text-primary" aria-hidden="true"></svg>
              <span class="truncate">Token do Atalho</span>
            </strong>
            @if (loadingStatus()) {
              <span class="h-3 w-40 max-w-full animate-pulse rounded-sm bg-muted"></span>
            } @else {
              <span class="text-xs leading-5 text-subtle">{{ tokenStatusText() }}</span>
            }
          </div>
          @if (loadingStatus()) {
            <span class="h-5 w-12 animate-pulse rounded-full bg-muted"></span>
          } @else {
            <isumi-tag [tone]="status()?.active ? 'emerald' : 'secondary'">{{ status()?.active ? "Ativo" : "Não configurado" }}</isumi-tag>
          }
        </div>

        @if (!loadingStatus() && generatedToken()) {
          <label class="grid gap-1.5 rounded-md bg-secondary p-2">
            <span class="flex flex-wrap items-center justify-between gap-2 text-xs font-medium leading-4 text-subtle">
              <span>Token gerado agora</span>
              <span class="text-warning">Copie agora. Ele não será exibido novamente.</span>
            </span>
            <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-1.5 items-center">
              <input isumiInput readonly [value]="generatedToken()" aria-label="Token gerado para o Atalho">
              <isumi-button type="button" size="lg" iconOnly variant="secondary" [disabled]="actionsBlocked()" (click)="copyText(generatedToken(), 'Token copiado.', 'shortcut-token-copy')">
                <svg icon lucideCopy class="size-4" aria-hidden="true"></svg>
              </isumi-button>
            </div>
          </label>
        }

        <div class="flex flex-wrap gap-2">
          <isumi-button type="button" mobileFull size="sm" [disabled]="actionsBlocked()" [loading]="saving()" (click)="generateToken()">
            <svg icon lucideRefreshCw class="size-4" aria-hidden="true"></svg>
            {{ status()?.active ? "Gerar novo token" : "Gerar token" }}
          </isumi-button>
          <isumi-button mobileFull type="button" variant="secondary" size="sm" [disabled]="actionsBlocked() || !status()?.active" [loading]="saving()" (click)="revokeToken()">
            <svg icon lucideTrash2 class="size-4" aria-hidden="true"></svg>
            Revogar
          </isumi-button>
        </div>
      </section>

      <section class="grid gap-2 rounded-lg bg-secondary/55 p-2.5">
        <div class="grid gap-1.5">
          <strong class="inline-flex items-center gap-2">
            <svg lucideLink class="size-4 text-primary" aria-hidden="true"></svg>
            Configuração do Atalho
          </strong>
          <span class="text-xs font-medium text-subtle">URL do endpoint</span>
          <div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5">
            <input isumiInput readonly [value]="data?.endpointUrl || ''" aria-label="URL do endpoint do Atalho">
            <isumi-button type="button" iconOnly variant="secondary" [disabled]="actionsBlocked()" (click)="copyText(data?.endpointUrl || '', 'URL copiada.', 'shortcut-url-copy')">
              <svg icon lucideCopy class="size-4" aria-hidden="true"></svg>
            </isumi-button>
          </div>
        </div>

        <div class="grid gap-2 min-[720px]:grid-cols-[0.9fr_1.1fr]">
          <ol class="m-0 grid content-start gap-1 rounded-md bg-secondary p-2 text-xs leading-4 text-muted-foreground">
            <li>1. Use Obter conteúdo de URL no app Atalhos.</li>
            <li>2. Método POST com Authorization: Bearer + token.</li>
            <li>3. Body somente com merchant e amount. A API preenche a data.</li>
          </ol>

          <pre class="m-0 overflow-x-auto whitespace-pre rounded-md bg-secondary p-2 text-caption leading-4 text-foreground"><code>{{ examplePayload }}</code></pre>
        </div>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MonthlyExpenseShortcutModalComponent implements OnInit {
  readonly data = injectIsumiModalData<MonthlyExpenseShortcutModalData>();
  readonly modalRef = injectIsumiModalRef<MonthlyExpenseShortcutModalData, void>();
  private readonly api = inject(MonthlyExpensesService);
  private readonly toast = inject(IsumiToastService);
  private readonly clipboard = inject(IsumiClipboardService);

  readonly status = signal<MonthlyExpenseIngestTokenStatus | null>(null);
  readonly generatedToken = signal("");
  readonly loadingStatus = signal(true);
  readonly saving = signal(false);
  readonly actionsBlocked = computed(() => this.loadingStatus() || this.saving());
  readonly examplePayload = `Authorization: Bearer SEU_TOKEN
Content-Type: application/json
Body: {"merchant":"Mercado Exemplo","amount":"R$ 45,90"}`;

  ngOnInit(): void {
    this.loadStatus();
  }

  tokenStatusText(): string {
    const status = this.status();

    if (!status && this.loadingStatus()) {
      return "Carregando status do token.";
    }

    if (!status) {
      return "Status indisponível. Tente novamente em instantes.";
    }

    if (!status.active) {
      return "Nenhum token ativo. Gere um token para configurar o Atalho.";
    }

    const lastUsed = status.lastUsedAt
      ? ` Último uso: ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(status.lastUsedAt))}.`
      : " Ainda não usado.";

    return `Token ativo terminado em ${status.tokenLast4}.${lastUsed}`;
  }

  generateToken(): void {
    if (this.actionsBlocked()) {
      return;
    }

    this.saving.set(true);
    this.api.createIngestToken().pipe(
      finalize(() => this.saving.set(false))
    ).subscribe({
      next: (status) => {
        this.status.set(status);
        this.generatedToken.set(status.token || "");
        this.toast.success("Token gerado. Copie agora para configurar o Atalho.", { id: "monthly-expense-shortcut-token-created" });
      },
      error: () => this.toast.error("Não foi possível gerar o token.", { id: "monthly-expense-shortcut-token-error" })
    });
  }

  revokeToken(): void {
    if (this.actionsBlocked() || !this.status()?.active) {
      return;
    }

    this.saving.set(true);
    this.api.revokeIngestToken().pipe(
      finalize(() => this.saving.set(false))
    ).subscribe({
      next: () => {
        this.status.set({ active: false });
        this.generatedToken.set("");
        this.toast.success("Token revogado.", { id: "monthly-expense-shortcut-token-revoked" });
      },
      error: () => this.toast.error("Não foi possível revogar o token.", { id: "monthly-expense-shortcut-token-revoke-error" })
    });
  }

  async copyText(value: string, successMessage: string, toastId: string): Promise<void> {
    if (!value || this.actionsBlocked()) {
      return;
    }

    try {
      await this.clipboard.copyText(value);
      this.toast.success(successMessage, { id: toastId });
    } catch {
      this.toast.error("Não foi possível copiar.", { id: `${toastId}-error` });
    }
  }

  private loadStatus(): void {
    this.loadingStatus.set(true);
    this.api.getIngestToken().pipe(
      finalize(() => this.loadingStatus.set(false))
    ).subscribe({
      next: (status) => this.status.set(status),
      error: () => this.toast.error("Não foi possível carregar a integração.", { id: "monthly-expense-shortcut-status-error" })
    });
  }

}

@Component({
  selector: "isumi-monthly-expense-item-modal",
  standalone: true,
  imports: [
    FormsModule,
    IsumiButtonComponent,
    IsumiChoiceChipsComponent,
    IsumiChoiceSelectComponent,
    LucideCircleDollarSign,
    LucideMinus,
    LucidePlus,
    LucideReceiptText,
    LucideX
  ],
  template: `
    <form class="flex max-h-[calc(min(720px,calc(100dvh-32px))-40px)] min-h-0 flex-col gap-4 overflow-hidden max-sm:max-h-[calc(100dvh-112px)]" (ngSubmit)="submit()">
      <header class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <h2 class="m-0 inline-flex items-center gap-2 text-xl font-semibold">
            <span class="grid size-8 place-items-center rounded-md bg-primary/15 text-on-primary">
              <svg lucideReceiptText class="size-4" aria-hidden="true"></svg>
            </span>
            {{ (data?.item ? "Editar " : "Adicionar ") + (isIncome() ? "entrada" : "gasto") }}
          </h2>
          <p class="m-0 mt-1 text-sm text-muted-foreground">{{ isIncome() ? "Valor, descrição e onde o dinheiro entrou." : "Valor, categoria e pagamento deste gasto." }}</p>
        </div>
        <isumi-button class="max-sm:hidden" variant="ghost" size="sm" iconOnly ariaLabel="Fechar modal" (click)="modalRef.close()">
          <svg icon lucideX class="size-4" aria-hidden="true"></svg>
          Fechar
        </isumi-button>
      </header>

      <div class="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto p-1.5">
        @if (canChooseKind) {
        <isumi-choice-chips label="Transação" [options]="kindOptions" [value]="isIncome() ? 'ENTRADA' : 'GASTO'" (valueChange)="setKind($event)" />
        }

        <label class="relative isolate grid gap-1 overflow-hidden rounded-xl bg-secondary px-4 py-3.5 transition-shadow focus-within:ring-4 focus-within:ring-primary-text/20">
          <svg lucideCircleDollarSign class="pointer-events-none absolute -bottom-6 -right-6 -z-10 size-28 text-emerald-500" aria-hidden="true"></svg>
          <span class="text-xs font-medium text-muted-foreground">{{ isIncome() ? "Valor" : "Valor total" }}</span>
          <span class="flex items-baseline gap-2">
            <span class="text-lg font-medium text-muted-foreground" aria-hidden="true">R$</span>
            <input #amountInput class="min-w-0 flex-1 border-0 bg-transparent p-0 text-3xl font-semibold tabular-nums text-foreground outline-none placeholder:text-muted-foreground"
              inputmode="numeric" name="itemTotal" [value]="itemTotal()" (input)="onTotalInput($event)" placeholder="0,00" required>
          </span>
        </label>

        <label class="grid gap-1 rounded-lg bg-secondary px-3.5 py-2.5 transition-shadow focus-within:ring-4 focus-within:ring-primary-text/20">
          <span class="text-xs font-medium text-muted-foreground">Descrição</span>
          <input class="min-w-0 border-0 bg-transparent p-0 text-base font-semibold text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground"
            name="itemDescription" [ngModel]="itemDescription()" (ngModelChange)="itemDescription.set($event.slice(0, 160))"
            maxlength="160" required [placeholder]="isIncome() ? 'Salário, freela, reembolso...' : 'Mercado, aluguel, academia...'">
        </label>

        @if (isIncome()) {
        <div class="grid grid-cols-2 items-start gap-3 max-sm:grid-cols-1">
          <isumi-choice-select label="Recebido em" [options]="paymentOptions()" [(value)]="itemPaymentMethodId" />
          <isumi-choice-chips label="Repetição" [options]="repeatOptions" [value]="itemType()" (valueChange)="setItemType($event)" />
        </div>
        } @else {
        <div class="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <isumi-choice-select label="Categoria" [options]="categoryOptions()" [(value)]="itemCategoryId" />
          <isumi-choice-select label="Pagamento" [options]="paymentOptions()" [(value)]="itemPaymentMethodId" />
        </div>

        <div class="grid grid-cols-2 items-start gap-3 max-sm:grid-cols-1">
        <isumi-choice-chips label="Tipo" [options]="typeOptions" [value]="itemType()" (valueChange)="setItemType($event)" />

        <div class="grid gap-1.5">
          <span class="px-1 text-xs font-medium text-muted-foreground">Parcelas</span>
          <div class="flex items-center gap-3">
            <div class="inline-flex items-center gap-1 rounded-lg bg-secondary p-1">
              <isumi-button type="button" variant="ghost" size="sm" iconOnly ariaLabel="Menos uma parcela"
                [disabled]="!!data?.item || itemInstallments() <= 1" (click)="adjustInstallments(-1)">
                <svg icon lucideMinus class="size-4" aria-hidden="true"></svg>
                Menos
              </isumi-button>
              <output class="min-w-10 text-center text-base font-semibold tabular-nums" aria-live="polite">{{ itemInstallments() }}x</output>
              <isumi-button type="button" variant="ghost" size="sm" iconOnly ariaLabel="Mais uma parcela"
                [disabled]="!!data?.item || itemInstallments() >= 120" (click)="adjustInstallments(1)">
                <svg icon lucidePlus class="size-4" aria-hidden="true"></svg>
                Mais
              </isumi-button>
            </div>
          </div>
        </div>
        </div>
        }
      </div>

      <footer class="flex justify-end gap-2 max-sm:grid max-sm:grid-cols-1">
        <isumi-button mobileFull variant="secondary" type="button" [disabled]="modalRef.processing()" (click)="modalRef.close()">Cancelar</isumi-button>
        <isumi-button mobileFull type="submit" [loading]="modalRef.processing()">
          {{ isIncome() ? "Salvar entrada" : "Salvar gasto" }}
        </isumi-button>
      </footer>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MonthlyExpenseItemModalComponent {
  readonly data = injectIsumiModalData<MonthlyExpenseItemModalData>();
  readonly modalRef = injectIsumiModalRef<MonthlyExpenseItemModalData, UpsertMonthlyExpenseItemRequest>();
  private readonly toast = inject(IsumiToastService);
  private readonly amountInput = viewChild<ElementRef<HTMLInputElement>>("amountInput");

  // Mesmos ícones e cores dos cards de composição da tela (variável = indigo, fixo = rose, reserva = cyan).
  readonly typeOptions: IsumiChoiceOption[] = [
    { value: "VARIAVEL", label: "Variável", icon: LucideGoal, color: "#6366f1" },
    { value: "FIXO", label: "Fixo", icon: LucideBrickWall, color: "#f43f5e" },
    { value: "RESERVA", label: "Reserva", icon: LucidePiggyBank, color: "#06b6d4" }
  ];

  readonly kindOptions: IsumiChoiceOption[] = [
    { value: "GASTO", label: "Gasto", icon: LucideTrendingDown, color: "#f43f5e" },
    { value: "ENTRADA", label: "Entrada", icon: LucideTrendingUp, color: "#10b981" }
  ];
  readonly repeatOptions: IsumiChoiceOption[] = [
    { value: "ENTRADA", label: "Só neste mês", icon: LucideCalendar, color: "#10b981" },
    { value: "ENTRADA_FIXA", label: "Todo mês", icon: LucideRepeat, color: "#10b981" }
  ];
  // Edição e aprovação de compra pendente não trocam entre gasto e entrada.
  readonly canChooseKind = !this.data?.item && this.data?.initialTotalCents === undefined;

  readonly activeCategories = signal(this.data?.activeCategories || []);
  readonly activePaymentMethods = signal(this.data?.activePaymentMethods || []);
  readonly itemDescription = signal(this.data?.item?.description || this.data?.initialDescription || "");
  readonly itemCategoryId = signal(this.data?.item?.categoryId || this.activeCategories()[0]?.id || "");
  readonly itemPaymentMethodId = signal(this.data?.item?.paymentMethodId || this.activePaymentMethods()[0]?.id || "");
  readonly itemTotal = signal(this.data?.item
    ? maskMoney(String(this.data.item.totalPurchaseCents))
    : this.data?.initialTotalCents
      ? maskMoney(String(this.data.initialTotalCents))
      : ""
  );
  readonly itemInstallments = signal(1);
  readonly itemType = signal<MonthlyExpenseType>(this.data?.item?.expenseType || "VARIAVEL");
  readonly isIncome = computed(() => isIncomeType(this.itemType()));

  readonly categoryOptions = computed<IsumiChoiceOption[]>(() => this.activeCategories().map((category) => ({
    value: category.id,
    label: category.name,
    color: category.color,
    icon: categoryIcon(category.id)
  })));
  readonly paymentOptions = computed<IsumiChoiceOption[]>(() => this.activePaymentMethods().map((method) => ({
    value: method.id,
    label: method.name,
    color: method.color,
    icon: paymentIcon(method.id),
    logo: PAYMENT_LOGOS[method.id]
  })));

  constructor() {
    afterNextRender(() => {
      this.amountInput()?.nativeElement.focus();
    });
  }

  setItemType(value: string): void {
    this.itemType.set(value as MonthlyExpenseType);
  }

  setKind(kind: string): void {
    this.itemType.set(kind === "ENTRADA" ? "ENTRADA" : "VARIAVEL");
  }

  adjustInstallments(delta: number): void {
    this.itemInstallments.update((current) => Math.min(120, Math.max(1, current + delta)));
  }

  // Máscara de moeda: os dígitos digitados entram pela direita, como em apps de banco (1 → 0,01; 12345 → 123,45).
  onTotalInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 11);
    const masked = digits ? maskMoney(digits) : "";

    this.itemTotal.set(masked);
    input.value = masked;
  }

  submit(): void {
    const payload = this.buildItemPayload();

    if (payload) {
      void this.modalRef.submit(payload);
    }
  }

  private buildItemPayload(): UpsertMonthlyExpenseItemRequest | null {
    const totalPurchaseCents = parseMoneyCents(this.itemTotal(), { allowZero: true });
    const description = this.itemDescription().trim();

    if (!description || (!this.isIncome() && !this.itemCategoryId()) || !this.itemPaymentMethodId() || totalPurchaseCents === null) {
      this.toast.error(this.isIncome() ? "Preencha descrição, recebimento e valor." : "Preencha descrição, categoria, pagamento e valor.", { id: "monthly-expense-item-invalid" });
      return null;
    }

    return {
      description,
      categoryId: this.isIncome() ? "entrada" : this.itemCategoryId(),
      paymentMethodId: this.itemPaymentMethodId(),
      totalPurchaseCents,
      installmentTotal: this.isIncome() ? 1 : Math.max(1, Math.trunc(Number(this.itemInstallments()) || 1)),
      expenseType: this.itemType()
    };
  }
}
