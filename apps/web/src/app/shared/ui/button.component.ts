import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";

export type IsumiButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "ghost-primary"
  | "destructive"
  | "ghost-destructive"
  | "secondary-destructive";
export type IsumiButtonSize = "sm" | "md" | "lg";
export type IsumiButtonType = "button" | "submit" | "reset";

@Component({
  selector: "isumi-button",
  standalone: true,
  host: {
    class: "inline-block",
    "[class.w-full]": "fullWidth()",
    "[class.max-sm:w-full]": "mobileFull()"
  },
  template: `
    <button [type]="type()" [disabled]="disabled() || loading()" [attr.role]="buttonRole()" [attr.aria-busy]="loading() ? true : null" [attr.aria-label]="ariaLabel()" [attr.aria-pressed]="ariaPressed()" [attr.aria-haspopup]="ariaHaspopup()" [attr.aria-expanded]="ariaExpanded()" [attr.aria-controls]="ariaControls()" [class]="buttonClasses()">
      @if (loading()) {
        <span class="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true"></span>
      } @else {
        <span class="contents" aria-hidden="true">
          <ng-content select="[icon]" />
        </span>
      }
      @if (!iconOnly()) {
        <span class="min-w-0 text-center leading-tight">
          <ng-content />
        </span>
      }
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IsumiButtonComponent {
  readonly variant = input<IsumiButtonVariant>("primary");
  readonly size = input<IsumiButtonSize>("md");
  readonly type = input<IsumiButtonType>("button");
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly fullWidth = input(false, { transform: booleanAttribute });
  readonly mobileFull = input(false, { transform: booleanAttribute });
  readonly iconOnly = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | null>(null);
  readonly ariaPressed = input<boolean | null>(null);
  readonly ariaHaspopup = input<string | null>(null);
  readonly ariaExpanded = input<boolean | null>(null);
  readonly ariaControls = input<string | null>(null);
  readonly buttonRole = input<string | null>(null);

  readonly buttonClasses = computed(() => {
    const variantClasses: Record<IsumiButtonVariant, string> = {
      primary: "bg-primary text-primary-foreground enabled:hover:brightness-110",
      secondary: "bg-secondary text-primary-text enabled:hover:bg-secondary/70",
      "secondary-destructive": "bg-secondary text-destructive enabled:hover:bg-destructive-fill enabled:hover:text-destructive-foreground",
      ghost: "bg-transparent text-muted-foreground enabled:hover:bg-secondary enabled:hover:text-foreground",
      "ghost-primary": "bg-transparent text-primary-text enabled:hover:bg-secondary",
      destructive: "bg-destructive-fill text-destructive-foreground enabled:hover:brightness-110",
      "ghost-destructive": "bg-transparent text-muted-foreground enabled:hover:bg-destructive-fill enabled:hover:text-destructive-foreground"
    };
    const sizeClasses: Record<IsumiButtonSize, string> = {
      sm: "min-h-9 px-3.5",
      md: "min-h-11 px-4",
      lg: "min-h-12 px-5"
    };
    const iconSizeClasses: Record<IsumiButtonSize, string> = {
      sm: "size-9",
      md: "size-11",
      lg: "size-12"
    };
    const widthClass = this.fullWidth() ? "w-full" : this.mobileFull() ? "max-sm:w-full" : "";
    const shapeClass = this.iconOnly() ? iconSizeClasses[this.size()] : sizeClasses[this.size()];

    return `inline-flex items-center justify-center gap-2 rounded-md text-sm font-semibold no-underline transition-[color,background-color,filter,opacity,transform] duration-150 enabled:active:scale-[0.97] enabled:active:opacity-80 enabled:hover:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40 ${variantClasses[this.variant()]} ${shapeClass} ${widthClass}`;
  });
}
