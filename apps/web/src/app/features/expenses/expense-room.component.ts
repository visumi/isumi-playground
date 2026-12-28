import { DatePipe } from "@angular/common";
import { HttpErrorResponse } from "@angular/common/http";
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, input, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { firstValueFrom } from "rxjs";
import { LucideArrowRight, LucideCalendar, LucideCircleCheck, LucideCircleDollarSign, LucideClock, LucideConciergeBell, LucideMinus, LucidePencil, LucidePlus, LucideFiles, LucideReceiptText, LucideTrash2, LucideUserPlus, LucideUsers, LucideWallet, LucideX, LucideFrown } from "@lucide/angular";
import { ExpensesService } from "../../core/api/expenses.service";
import { ExpenseItem, ExpenseItemSplit, ExpenseParticipant, ExpenseParticipantTotal, ExpenseRoomDetail, UpsertExpenseItemRequest } from "../../core/api/api.types";
import { AuthService } from "../../core/auth/auth.service";
import { IsumiAvatarComponent, IsumiButtonComponent, IsumiCheckboxComponent, IsumiChoiceOption, IsumiChoiceSelectComponent, IsumiClipboardService, IsumiEmptyStateComponent, IsumiInputDirective, IsumiModalService, IsumiTagComponent, IsumiToastService, IsumiTooltipComponent, injectIsumiModalData, injectIsumiModalRef } from "../../shared/ui";
import { formatBrl, maskMoney, parseMoneyCents } from "../../shared/utils/money";

interface ExpenseItemModalData {
  participants: ExpenseParticipant[];
  item?: ExpenseItem;
}

interface DeleteExpenseRoomModalData {
  roomName: string;
}

const MAX_SPLIT_UNITS = 99;
const ITEM_MODAL_PANEL_CLASS = "sm:w-[min(100%,720px)]";

@Component({
  selector: "isumi-expense-item-modal",
  standalone: true,
  imports: [FormsModule, IsumiAvatarComponent, IsumiButtonComponent, IsumiInputDirective, IsumiChoiceSelectComponent, LucideCircleDollarSign, LucideMinus, LucidePlus, LucideReceiptText, LucideX, IsumiTagComponent],
  template: `
    <form class="flex max-h-[calc(min(720px,calc(100dvh-32px))-40px)] min-h-0 flex-col gap-5 overflow-hidden max-sm:max-h-[calc(100dvh-112px)]" (ngSubmit)="submit()">
      <header class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <h2 class="m-0 inline-flex items-center gap-2 text-xl font-semibold">
            <span class="grid size-8 place-items-center rounded-md bg-primary/15 text-on-primary">
              <svg lucideReceiptText class="size-4" aria-hidden="true"></svg>
            </span>
            {{ data?.item ? "Editar item" : "Adicionar item" }}
          </h2>
          <p class="m-0 mt-1 max-w-[52ch] text-sm leading-6 text-muted-foreground">Informe quem pagou e como o valor entra na divisão.</p>
        </div>
        <isumi-button class="max-sm:hidden" variant="ghost" size="sm" iconOnly ariaLabel="Fechar modal" (click)="modalRef.close()">
          <svg icon lucideX class="size-4" aria-hidden="true"></svg>
          Fechar
        </isumi-button>
      </header>

      <div class="grid min-h-0 flex-1 auto-rows-max content-start gap-3 overflow-y-auto overscroll-contain p-1.5">
        <label class="relative isolate grid gap-1 overflow-hidden rounded-xl bg-secondary px-4 py-3.5 transition-shadow focus-within:ring-4 focus-within:ring-primary-text/20">
          <svg lucideCircleDollarSign class="pointer-events-none absolute -bottom-6 -right-6 -z-10 size-28 text-emerald-500" aria-hidden="true"></svg>
          <span class="text-xs font-medium text-muted-foreground">Valor</span>
          <span class="flex items-baseline gap-2">
            <span class="text-lg font-medium text-muted-foreground" aria-hidden="true">R$</span>
            <input class="min-w-0 flex-1 border-0 bg-transparent p-0 text-3xl font-semibold tabular-nums text-foreground outline-none placeholder:text-muted-foreground"
              inputmode="numeric" name="amount" [value]="amount()" (input)="onAmountInput($event)" placeholder="0,00" required>
          </span>
        </label>

        <label class="grid gap-1 rounded-lg bg-secondary px-3.5 py-2.5 transition-shadow focus-within:ring-4 focus-within:ring-primary-text/20">
          <span class="text-xs font-medium text-muted-foreground">Item</span>
          <input class="min-w-0 border-0 bg-transparent p-0 text-base font-semibold text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground"
            name="description" [ngModel]="description()" (ngModelChange)="description.set($event.slice(0, 160))"
            maxlength="160" autocomplete="off" placeholder="Mercado, hospedagem, ingresso..." required>
        </label>

        <isumi-choice-select label="Quem pagou" [options]="payerOptions()" [(value)]="payerParticipantId" />

        <section class="grid gap-2" aria-labelledby="split-title">
          <div class="flex items-end justify-between gap-3 px-1">
            <div>
              <h3 id="split-title" class="m-0 text-sm font-medium text-muted-foreground">Partes de cada pessoa</h3>
              <p class="m-0 mt-1 text-xs leading-5 text-subtle">Use 0 para tirar alguém desta divisão.</p>
            </div>
            <isumi-tag tone="primary">
              {{ totalSplitUnits() }} parte(s)
            </isumi-tag>
          </div>

          <div class="grid gap-1.5">
          @for (participant of participants(); track participant.id) {
            <div class="grid gap-2 rounded-lg bg-secondary px-3 py-2.5">
              <div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <div class="flex min-w-0 items-center gap-3">
                  <isumi-avatar size="md" [src]="participant.picture" [name]="participant.name" />
                  <div class="min-w-0">
                    <strong class="block truncate text-sm">{{ participant.name }}</strong>
                    <span class="text-xs text-subtle">{{ splitPercent(participant.id) }}% da divisão</span>
                  </div>
                </div>

                <div class="grid grid-cols-[36px_64px_36px] items-center gap-1.5">
                  <isumi-button type="button" variant="ghost" size="sm" iconOnly ariaLabel="Diminuir partes de {{ participant.name }}" (click)="decrementSplitUnit(participant.id)">
                    <svg icon lucideMinus class="size-4" aria-hidden="true"></svg>
                    Diminuir
                  </isumi-button>
                  <input
                    isumiInput
                    size="sm"
                    class="text-center font-semibold tabular-nums"
                    type="number"
                    min="0"
                    [max]="maxSplitUnits"
                    step="1"
                    [name]="'split-' + participant.id"
                    [ngModel]="splitUnit(participant.id)"
                    (ngModelChange)="setSplitUnit(participant.id, $event)"
                    aria-label="Partes de {{ participant.name }}"
                  >
                  <isumi-button type="button" variant="ghost" size="sm" iconOnly ariaLabel="Aumentar partes de {{ participant.name }}" (click)="incrementSplitUnit(participant.id)">
                    <svg icon lucidePlus class="size-4" aria-hidden="true"></svg>
                    Aumentar
                  </isumi-button>
                </div>
              </div>

              <div class="h-1.5 overflow-hidden rounded-full bg-muted">
                <div class="h-full rounded-full bg-primary transition-[width]" [style.width.%]="splitPercent(participant.id)"></div>
              </div>
            </div>
          }
          </div>
        </section>
      </div>

      <footer class="flex justify-end gap-2 max-sm:grid max-sm:grid-cols-1">
        <isumi-button mobileFull variant="secondary" type="button" [disabled]="modalRef.processing()" (click)="modalRef.close()">Cancelar</isumi-button>
        <isumi-button mobileFull type="submit" [disabled]="!canSubmit()" [loading]="modalRef.processing()">
          {{ data?.item ? "Salvar item" : "Adicionar item" }}
        </isumi-button>
      </footer>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExpenseItemModalComponent {
  readonly data = injectIsumiModalData<ExpenseItemModalData>();
  readonly modalRef = injectIsumiModalRef<ExpenseItemModalData, UpsertExpenseItemRequest>();
  private readonly toast = inject(IsumiToastService);
  readonly participants = computed(() => this.data?.participants || []);
  readonly description = signal(this.data?.item?.description || "");
  readonly amount = signal(this.data?.item ? maskMoney(String(this.data.item.amountCents)) : "");
  readonly payerParticipantId = signal(this.data?.item?.payerParticipantId || this.participants()[0]?.id || "");
  readonly splitUnits = signal<Record<string, number>>(this.initialSplitUnits());
  readonly maxSplitUnits = MAX_SPLIT_UNITS;
  readonly payerOptions = computed<IsumiChoiceOption[]>(() =>
    this.participants().map((participant) => ({ value: participant.id, label: participant.name, picture: participant.picture ?? null }))
  );
  readonly totalSplitUnits = computed(() =>
    Object.values(this.splitUnits()).reduce((total, shareUnits) => total + Math.max(0, shareUnits), 0)
  );
  readonly canSubmit = computed(() =>
    Boolean(parseMoneyCents(this.amount()) && this.payerParticipantId() && this.totalSplitUnits() > 0)
  );

  splitUnit(participantId: string): number {
    return this.splitUnits()[participantId] || 0;
  }

  setSplitUnit(participantId: string, value: string | number): void {
    const parsed = Number(value) || 0;
    this.splitUnits.update((units) => ({ ...units, [participantId]: Math.min(MAX_SPLIT_UNITS, Math.max(0, Math.trunc(parsed))) }));
  }

  // Máscara de moeda: os dígitos entram pela direita, como no modal de gasto mensal.
  onAmountInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 11);
    const masked = digits ? maskMoney(digits) : "";

    this.amount.set(masked);
    input.value = masked;
  }

  incrementSplitUnit(participantId: string): void {
    this.setSplitUnit(participantId, this.splitUnit(participantId) + 1);
  }

  decrementSplitUnit(participantId: string): void {
    this.setSplitUnit(participantId, this.splitUnit(participantId) - 1);
  }

  splitPercent(participantId: string): number {
    const total = this.totalSplitUnits();

    if (total === 0) {
      return 0;
    }

    return Math.round((this.splitUnit(participantId) / total) * 100);
  }

  submit(): void {
    const payload = this.buildPayload();

    if (payload) {
      void this.modalRef.submit(payload);
    }
  }

  private initialSplitUnits(): Record<string, number> {
    const item = this.data?.item;

    // Item novo divide entre todos; item salvo não guarda quem ficou com 0 partes, então ausente é 0.
    return Object.fromEntries(this.participants().map((participant) => [
      participant.id,
      item ? item.splits.find((split) => split.participantId === participant.id)?.shareUnits ?? 0 : 1
    ]));
  }

  private buildPayload(): UpsertExpenseItemRequest | null {
    const amountCents = parseMoneyCents(this.amount());
    const splits = Object.entries(this.splitUnits())
      .filter(([, shareUnits]) => shareUnits > 0)
      .map(([participantId, shareUnits]) => ({ participantId, shareUnits }));

    if (!amountCents || !this.payerParticipantId() || splits.length === 0) {
      this.toast.error("Informe valor, pagador e pelo menos uma pessoa com partes.", {
        id: "expense-item-validation-error"
      });
      return null;
    }

    return {
      description: this.description().trim() || "Gasto",
      amountCents,
      payerParticipantId: this.payerParticipantId(),
      splits
    };
  }
}

@Component({
  selector: "isumi-delete-expense-room-modal",
  standalone: true,
  imports: [IsumiButtonComponent, LucideTrash2, LucideX],
  template: `
    <div class="grid gap-5">
      <header class="flex items-start justify-between gap-4">
        <div>
          <div class="mb-3 grid size-10 place-items-center rounded-sm bg-destructive/15 text-on-destructive">
            <svg icon lucideTrash2 class="size-5" aria-hidden="true"></svg>
          </div>
          <h2 class="m-0 text-xl font-semibold">Excluir sala</h2>
          <p class="m-0 mt-2 max-w-[52ch] text-sm leading-6 text-muted-foreground">
            Isto remove a sala "{{ data?.roomName || "esta sala" }}", seus itens, participantes e acertos. Esta ação não pode ser desfeita.
          </p>
        </div>
        <isumi-button class="max-sm:hidden" variant="ghost" size="sm" iconOnly ariaLabel="Fechar confirmação" (click)="modalRef.close(false)">
          <svg icon lucideX class="size-4" aria-hidden="true"></svg>
          Fechar
        </isumi-button>
      </header>

      <footer class="flex justify-end gap-2 max-sm:grid max-sm:grid-cols-1">
        <isumi-button mobileFull variant="secondary" type="button" [disabled]="modalRef.processing()" (click)="modalRef.close(false)">Cancelar</isumi-button>
        <isumi-button mobileFull variant="destructive" type="button" [loading]="modalRef.processing()" (click)="modalRef.submit(true)">
          <svg icon lucideTrash2 class="size-4" aria-hidden="true"></svg>
          Excluir sala
        </isumi-button>
      </footer>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeleteExpenseRoomModalComponent {
  readonly data = injectIsumiModalData<DeleteExpenseRoomModalData>();
  readonly modalRef = injectIsumiModalRef<DeleteExpenseRoomModalData, boolean>();
}

@Component({
  selector: "isumi-expense-room",
  standalone: true,
  imports: [DatePipe, FormsModule, IsumiAvatarComponent, IsumiButtonComponent, IsumiCheckboxComponent, IsumiEmptyStateComponent, IsumiInputDirective, IsumiTagComponent, IsumiTooltipComponent, LucideArrowRight, LucideCalendar, LucideCircleCheck, LucideClock, LucideWallet, LucideReceiptText, LucidePencil, LucidePlus, LucideConciergeBell, LucideFiles, LucideTrash2, LucideUserPlus, LucideUsers, LucideFrown],
  templateUrl: "./expense-room.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExpenseRoomComponent implements OnInit, OnDestroy {
  private readonly expenses = inject(ExpensesService);
  private readonly modal = inject(IsumiModalService);
  private readonly router = inject(Router);
  private readonly toast = inject(IsumiToastService);
  private readonly clipboard = inject(IsumiClipboardService);
  private readonly autoRefreshMs = 5000;
  private autoRefreshTimer: ReturnType<typeof setInterval> | null = null;
  private copyFeedbackTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshingRoom = false;
  private readonly handleVisibilityChange = (): void => this.syncAutoRefreshWithVisibility();
  readonly auth = inject(AuthService);

  readonly roomId = input.required<string>();
  readonly detail = signal<ExpenseRoomDetail | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly savingItemId = signal<string | null>(null);
  readonly deletingItemId = signal<string | null>(null);
  readonly deletingRoom = signal(false);
  readonly copiedInviteUrl = signal(false);
  readonly error = signal<string | null>(null);
  readonly guestName = signal("");
  readonly savingItemPaymentKey = signal<string | null>(null);
  readonly participants = computed(() => this.detail()?.participants || []);
  readonly isOwner = computed(() => this.detail()?.room.ownerUserId === this.auth.profile()?.uid);
  readonly unpaidSettlementCents = computed(() =>
    (this.detail()?.settlements || [])
      .reduce((total, settlement) => total + settlement.amountCents, 0)
  );
  readonly paidItemShareCents = computed(() =>
    (this.detail()?.items || []).reduce((total, item) => total + item.splits
      .filter((split) => split.participantId !== item.payerParticipantId && split.paid)
      .reduce((itemTotal, split) => itemTotal + split.amountCents, 0), 0)
  );
  readonly pendingSettlements = computed(() => this.detail()?.settlements || []);
  readonly allItemsPaid = computed(() => {
    const items = this.detail()?.items || [];
    return items.length > 0 && items.every((item) => this.isItemPaid(item));
  });
  ngOnInit(): void {
    this.loadRoom();
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.startAutoRefresh();
  }

  ngOnDestroy(): void {
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    this.stopAutoRefresh();
    this.clearCopyFeedbackTimer();
  }

  loadRoom(): void {
    this.refreshRoom({ showLoading: true });
  }

  private refreshRoom(options: { showLoading?: boolean; silent?: boolean } = {}): void {
    if (this.saving() || this.deletingRoom() || this.refreshingRoom) {
      return;
    }

    const showLoading = options.showLoading ?? false;
    this.refreshingRoom = true;

    if (showLoading) {
      this.loading.set(true);
      this.error.set(null);
    }

    this.expenses.getRoom(this.roomId()).subscribe({
      next: (detail) => this.setDetail(detail),
      error: (error: unknown) => this.handleRoomLoadError(error, { showLoading, silent: options.silent ?? false }),
      complete: () => {
        if (showLoading) {
          this.loading.set(false);
        }
        this.refreshingRoom = false;
      }
    });
  }

  addGuest(): void {
    const name = this.guestName().trim();
    if (!name) {
      return;
    }

    this.saving.set(true);
    this.expenses.createGuest(this.roomId(), { name }).subscribe({
      next: (updated) => {
        this.guestName.set("");
        this.setDetail(updated);
      },
      error: () => {
        this.toast.error("Não foi possível adicionar a pessoa.", { id: "expense-add-guest-error" });
        this.saving.set(false);
      },
      complete: () => this.saving.set(false)
    });
  }

  removeParticipant(participant: ExpenseParticipant): void {
    this.saving.set(true);
    this.error.set(null);
    this.expenses.deleteParticipant(this.roomId(), participant.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.loadRoom();
      },
      error: () => {
        this.toast.error("Não foi possível remover este participante. Ele já está em gastos, divisões ou acertos.", {
          id: "expense-remove-participant-error"
        });
        this.saving.set(false);
      },
      complete: () => this.saving.set(false)
    });
  }

  canRemoveParticipant(participant: ExpenseParticipant): boolean {
    return this.isOwner() && participant.role !== "owner";
  }

  openNewItemModal(): void {
    this.modal.open<ExpenseItemModalComponent, ExpenseItemModalData, UpsertExpenseItemRequest>(ExpenseItemModalComponent, {
      data: { participants: this.participants() },
      ariaLabel: "Adicionar item da divisão",
      panelClass: ITEM_MODAL_PANEL_CLASS,
      onSubmit: (payload) => this.saveItemPayload(payload)
    });
  }

  editItem(item: ExpenseItem): void {
    this.modal.open<ExpenseItemModalComponent, ExpenseItemModalData, UpsertExpenseItemRequest>(ExpenseItemModalComponent, {
      data: { participants: this.participants(), item },
      ariaLabel: "Editar item da divisão",
      panelClass: ITEM_MODAL_PANEL_CLASS,
      onSubmit: (payload) => this.saveItemPayload(payload, item.id)
    });
  }

  deleteItem(item: ExpenseItem): void {
    if (this.deletingItemId()) {
      return;
    }

    this.deletingItemId.set(item.id);
    this.error.set(null);
    this.expenses.deleteItem(this.roomId(), item.id).subscribe({
      next: () => this.loadRoom(),
      error: () => {
        this.toast.error("Não foi possível remover o item.", { id: "expense-delete-item-error" });
        this.deletingItemId.set(null);
      },
      complete: () => this.deletingItemId.set(null)
    });
  }

  openDeleteRoomModal(): void {
    const room = this.detail()?.room;

    if (!room || !this.isOwner() || this.deletingRoom()) {
      return;
    }

    this.modal.open<DeleteExpenseRoomModalComponent, DeleteExpenseRoomModalData, boolean>(DeleteExpenseRoomModalComponent, {
      data: { roomName: room.name },
      ariaLabel: "Confirmar exclusão da sala",
      closeOnBackdrop: false,
      onSubmit: () => this.deleteRoom()
    });
  }

  async copyInviteUrl(): Promise<void> {
    const inviteUrl = this.inviteUrl();

    try {
      await this.clipboard.copyText(inviteUrl);
      this.error.set(null);
      this.copiedInviteUrl.set(true);
      this.toast.success("Link de convite copiado.", { id: "expense-invite-url-copied" });
      this.clearCopyFeedbackTimer();
      this.copyFeedbackTimer = setTimeout(() => this.copiedInviteUrl.set(false), 2500);
    } catch {
      this.toast.error("Não foi possível copiar o link da sala.", { id: "expense-invite-url-copy-error" });
    }
  }

  updateItemSplitPaid(item: ExpenseItem, split: ExpenseItemSplit, paid: boolean): void {
    if (!this.canUpdateItemSplitPayment(item, split)) {
      return;
    }

    const key = this.itemPaymentKey(item, split);
    this.saving.set(true);
    this.savingItemPaymentKey.set(key);
    this.error.set(null);
    this.expenses.updateItemPayment(this.roomId(), {
      itemId: item.id,
      participantId: split.participantId,
      paid
    }).subscribe({
      next: (updated) => this.setDetail(updated),
      error: () => {
        this.toast.error("Não foi possível atualizar o pagamento da parte.", { id: "expense-item-payment-update-error" });
        this.finishSavingItemPayment();
      },
      complete: () => this.finishSavingItemPayment()
    });
  }

  isItemPaid(item: ExpenseItem): boolean {
    const payableSplits = item.splits.filter((split) => !this.isItemSplitAutomaticallyPaid(item, split));
    return payableSplits.length === 0 || payableSplits.every((split) => split.paid);
  }

  isItemSplitAutomaticallyPaid(item: ExpenseItem, split: ExpenseItemSplit): boolean {
    return split.participantId === item.payerParticipantId;
  }

  canUpdateItemSplitPayment(item: ExpenseItem, split: ExpenseItemSplit): boolean {
    if (this.isItemSplitAutomaticallyPaid(item, split)) {
      return false;
    }

    const participant = this.participants().find((item) => item.id === split.participantId);
    const userId = this.auth.profile()?.uid;
    return Boolean(participant && (participant.kind === "guest" || participant.userId === userId));
  }

  isItemPaymentSaving(item: ExpenseItem, split: ExpenseItemSplit): boolean {
    return this.savingItemPaymentKey() === this.itemPaymentKey(item, split);
  }

  participantName(participantId: string): string {
    return this.participants().find((participant) => participant.id === participantId)?.name || "Pessoa";
  }

  participantPicture(participantId: string): string | null | undefined {
    return this.participants().find((participant) => participant.id === participantId)?.picture;
  }

  participantRoleLabel(participant: ExpenseParticipant): string {
    return participant.role === "owner" ? "Dono" : participant.kind === "guest" ? "Convidado" : "Membro";
  }

  money(amountCents: number): string {
    return formatBrl(amountCents);
  }

  participantTotal(participantId: string): ExpenseParticipantTotal {
    return this.detail()?.participantTotals.find((total) => total.participantId === participantId) || {
      participantId,
      subtotalCents: 0,
      totalCents: 0
    };
  }

  private inviteUrl(): string {
    const invite = this.detail()?.room.inviteToken;
    const path = this.router.serializeUrl(
      this.router.createUrlTree(["/tools/expenses", this.roomId()], { queryParams: invite ? { invite } : {} })
    );
    return `${window.location.origin}${path}`;
  }

  private clearCopyFeedbackTimer(): void {
    if (this.copyFeedbackTimer) {
      clearTimeout(this.copyFeedbackTimer);
      this.copyFeedbackTimer = null;
    }
  }

  private setDetail(detail: ExpenseRoomDetail): void {
    this.detail.set(detail);
  }

  private handleRoomLoadError(error: unknown, options: { showLoading: boolean; silent: boolean }): void {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      this.detail.set(null);
      this.stopAutoRefresh();
      void this.router.navigate(["/tools/expenses", this.roomId()]);
    } else if (!options.silent) {
      this.error.set("Não foi possível carregar esta sala.");
      this.toast.error("Não foi possível carregar esta sala.", { id: "expense-room-load-error" });
    }

    if (options.showLoading) {
      this.loading.set(false);
    }

    this.refreshingRoom = false;
  }

  private itemPaymentKey(item: ExpenseItem, split: ExpenseItemSplit): string {
    return `${item.id}:${split.participantId}`;
  }

  private finishSavingItemPayment(): void {
    this.saving.set(false);
    this.savingItemPaymentKey.set(null);
  }

  private async deleteRoom(): Promise<void> {
    if (this.deletingRoom()) {
      return;
    }

    this.deletingRoom.set(true);
    this.error.set(null);
    this.stopAutoRefresh();
    try {
      await firstValueFrom(this.expenses.deleteRoom(this.roomId()));
      this.toast.success("Sala excluída.", { id: "expense-delete-room-success" });
      await this.router.navigate(["/tools/expenses"]);
    } catch (error) {
      this.toast.error("Não foi possível excluir esta sala.", { id: "expense-delete-room-error" });
      this.startAutoRefresh();
      throw error;
    } finally {
      this.deletingRoom.set(false);
    }
  }

  private startAutoRefresh(): void {
    if (document.visibilityState !== "visible" || this.autoRefreshTimer) {
      return;
    }

    this.autoRefreshTimer = setInterval(() => {
      this.refreshRoom({ silent: true });
    }, this.autoRefreshMs);
  }

  private stopAutoRefresh(): void {
    if (this.autoRefreshTimer) {
      clearInterval(this.autoRefreshTimer);
      this.autoRefreshTimer = null;
    }
  }

  private syncAutoRefreshWithVisibility(): void {
    if (document.visibilityState === "visible") {
      this.refreshRoom({ silent: true });
      this.startAutoRefresh();
      return;
    }

    this.stopAutoRefresh();
  }

  private async saveItemPayload(payload: UpsertExpenseItemRequest, itemId?: string): Promise<void> {
    const request = itemId
      ? this.expenses.updateItem(this.roomId(), itemId, payload)
      : this.expenses.createItem(this.roomId(), payload);

    this.saving.set(true);
    this.savingItemId.set(itemId ?? "new");
    this.error.set(null);
    try {
      this.setDetail(await firstValueFrom(request));
    } catch (error) {
      this.toast.error("Não foi possível salvar o item. Confira valor, pagador e partes.", {
          id: "expense-save-item-error"
      });
      throw error;
    } finally {
      this.saving.set(false);
      this.savingItemId.set(null);
    }
  }

}
