const MAX_HEIGHT_PX = 320;
const GAP_PX = 4;
const VIEWPORT_MARGIN_PX = 8;

/** Posiciona um popover já aberto abaixo (ou acima, se faltar espaço) do elemento âncora, com a largura dele. */
export function positionPopover(panel: HTMLElement, anchor: HTMLElement): void {
  const rect = anchor.getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - VIEWPORT_MARGIN_PX - GAP_PX;
  const above = rect.top - VIEWPORT_MARGIN_PX - GAP_PX;

  panel.style.position = "fixed";
  panel.style.inset = "auto";
  panel.style.left = `${rect.left}px`;
  panel.style.width = `${rect.width}px`;
  panel.style.maxHeight = `${MAX_HEIGHT_PX}px`;

  const natural = panel.offsetHeight;
  const openUpward = natural > below && above > below;
  const maxHeight = Math.min(MAX_HEIGHT_PX, openUpward ? above : below);
  panel.style.maxHeight = `${maxHeight}px`;
  panel.style.top = `${openUpward ? rect.top - GAP_PX - Math.min(natural, maxHeight) : rect.bottom + GAP_PX}px`;
}
