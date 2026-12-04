import IconToastSuccess from "@/assets/icons/toast-success.svg?react";
import IconToastWarning from "@/assets/icons/toast-warning.svg?react";
import IconToastError from "@/assets/icons/toast-error.svg?react";
import IconToastInfo from "@/assets/icons/toast-info.svg?react";
import IconChevronRight from "@/assets/icons/chevron-right.svg?react";
import IconClose from "@/assets/icons/close.svg?react";

/**
 * Tone carries no background or border colour — only the glyph is tinted, and
 * each tone has its own shape, so tone never rests on colour alone. Toast-only
 * glyph files keep the shared success/info/warning icons untouched.
 */
const TONES = {
  success: { icon: IconToastSuccess, tint: "text-success" },
  warning: { icon: IconToastWarning, tint: "text-warning" },
  error: { icon: IconToastError, tint: "text-error" },
  info: { icon: IconToastInfo, tint: "text-brand" },
  neutral: { icon: null, tint: "" },
};

/**
 * One transient message. Positioned and stacked by the provider — a caller
 * only ever asks for a toast, it never places one.
 *
 * Errors use `role="alert"` so they interrupt; everything else is `status`,
 * which queues. That distinction is the whole reason the two roles exist, and
 * getting it backwards is how a chat ends up reading every "message sent" out
 * loud over the top of what someone is actually saying.
 *
 * The role lives on the container, so the container cannot also be a button.
 * A clickable toast gets an inner button stretched over the whole card
 * instead, with the dismiss button as a sibling raised above it — the card
 * reads as one target without nesting one button inside another.
 *
 * Dismiss and the action buttons are 44px below md and shrink to the 28px
 * chip from md up: a thumb needs the whole target, a cursor does not, and a
 * 44px square would dominate the card on desktop. The `-my-2` lets the taller
 * hit area reach back into the card's own 12px padding instead of stretching
 * the card, so a one-line toast is the same height on a phone as on a desktop
 * while the thumb still gets its 44px.
 *
 * @param {string} title
 * @param {string} [description]
 * @param {keyof TONES} [tone]
 * @param {() => void} [onDismiss]
 * @param {() => void} [onClick] - makes the whole card open its target, e.g.
 *   the conversation a new-message alert is about. Dismiss keeps its own
 *   handler and stops propagation, so closing it never also navigates.
 * @param {{label: string, onClick: () => void}[]} [actions] - optional
 *   buttons such as "Undo" or "Try again", shown under the description.
 */
export default function Toast({
  title,
  description,
  tone = "neutral",
  onDismiss,
  onClick,
  actions,
}) {
  const { icon: Icon, tint } = TONES[tone] ?? TONES.neutral;
  const isError = tone === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`pointer-events-auto relative flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-surface py-3 pl-3.5 pr-2 shadow-toast ${
        onClick ? "group/toast transition-colors hover:border-muted" : ""
      }`}
    >
      {Icon && (
        <Icon
          className={`mt-px size-5 shrink-0 ${tint}`}
          aria-hidden="true"
        />
      )}

      <div className="min-w-0 flex-1">
        <p className="text-body font-semibold text-ink">{title}</p>
        {description && (
          <p className="mt-0.5 text-label font-normal text-muted">
            {description}
          </p>
        )}

        {actions?.length > 0 && (
          // Raised above the stretched link so these stay separately clickable.
          <div className="relative z-10 mt-2 flex flex-wrap gap-2">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  action.onClick();
                }}
                className="-my-2 inline-flex min-h-11 items-center rounded-lg border border-line px-2.5 text-label font-semibold text-ink transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 md:my-0 md:h-7 md:min-h-0"
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {onClick && (
        <>
          <IconChevronRight
            className="mt-px size-4 shrink-0 text-muted transition-[color,transform] group-hover/toast:translate-x-0.5 group-hover/toast:text-ink"
            aria-hidden="true"
          />
          {/* Stretched over the card so the whole surface is the target,
              while the roles above and the dismiss below stay intact. */}
          <button
            type="button"
            onClick={onClick}
            className="absolute inset-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span className="sr-only">{title}</span>
          </button>
        </>
      )}

      {onDismiss && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDismiss();
          }}
          aria-label="Dismiss"
          className="relative z-10 -my-2 grid size-11 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink active:bg-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:my-0 md:size-7"
        >
          <IconClose className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
