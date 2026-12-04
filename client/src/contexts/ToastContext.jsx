import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Toast from "@/components/ui/Toast";
import { createToastTimer } from "../lib/toastTimer";

const ToastContext = createContext(null);

// Long enough to read a sentence, short enough not to become furniture.
const AUTO_DISMISS_MS = 5000;

// Newest on top; a fourth toast pushes the oldest out.
const MAX_VISIBLE = 3;

const ENTER_MS = 0.24;
const EXIT_MS = 0.24;
const ENTER_EASE = [0.2, 0.8, 0.2, 1];
const EXIT_EASE = [0.4, 0, 1, 1];

/**
 * Enter opens the slot's height first, then fades the card down into it;
 * exit reverses that — the card leaves sideways, then the slot collapses.
 * Doing it in that order is what stops the rest of the stack jumping.
 */
const SLOT_MOTION = {
  initial: { height: 0, opacity: 0, y: -6 },
  animate: {
    height: "auto",
    opacity: 1,
    y: 0,
    transition: {
      height: { duration: ENTER_MS * 0.4, ease: ENTER_EASE },
      opacity: { duration: ENTER_MS * 0.6, delay: ENTER_MS * 0.4 },
      y: { duration: ENTER_MS * 0.6, delay: ENTER_MS * 0.4, ease: ENTER_EASE },
    },
  },
  exit: {
    height: 0,
    opacity: 0,
    x: 12,
    transition: {
      opacity: { duration: EXIT_MS * 0.5, ease: EXIT_EASE },
      x: { duration: EXIT_MS * 0.5, ease: EXIT_EASE },
      height: { duration: EXIT_MS * 0.5, delay: EXIT_MS * 0.5, ease: EXIT_EASE },
    },
  },
};

// Reduced motion: appear and leave in one frame, stack reflows in one step.
const STATIC_MOTION = {
  initial: false,
  animate: {},
  exit: { transition: { duration: 0 } },
};

/**
 * Owns the toast list and renders the stack.
 *
 * Timers live in a ref rather than on the toast objects so that clearing them
 * on unmount does not need the current state in the effect's closure. A timer
 * left running after the provider is gone would fire into a dead setter.
 *
 * @param {React.ReactNode} children
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const timers = useRef(new Map());
  const reduceMotion = useReducedMotion();

  const dismiss = useCallback((id) => {
    timers.current.get(id)?.dispose();
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const toast = useCallback(
    (options) => {
      const id = (nextId.current += 1);
      timers.current.set(
        id,
        createToastTimer(() => dismiss(id), AUTO_DISMISS_MS),
      );
      setToasts((current) => {
        const next = [...current, { ...options, id }];
        // Drop the oldest beyond the cap, and its timer with it.
        for (const stale of next.slice(0, -MAX_VISIBLE)) {
          timers.current.get(stale.id)?.dispose();
          timers.current.delete(stale.id);
        }
        return next.slice(-MAX_VISIBLE);
      });
      return id;
    },
    [dismiss],
  );

  useEffect(
    () => () => {
      timers.current.forEach((timer) => timer.dispose());
      timers.current.clear();
    },
    [],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);
  const slot = reduceMotion ? STATIC_MOTION : SLOT_MOTION;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        // Bottom-centred on a phone, where the sheet and the keyboard both live
        // at the bottom; top-right on desktop, out of the way of the composer.
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 md:inset-x-auto md:right-6 md:top-6 md:bottom-auto md:items-end">
          <AnimatePresence initial={false}>
            {toasts.map((item) => (
              <motion.div
                key={item.id}
                initial={slot.initial}
                animate={slot.animate}
                exit={slot.exit}
                onMouseEnter={() => timers.current.get(item.id)?.pause("hover")}
                onMouseLeave={() => timers.current.get(item.id)?.resume("hover")}
                onFocusCapture={() => timers.current.get(item.id)?.pause("focus")}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget))
                    timers.current.get(item.id)?.resume("focus");
                }}
                className="w-full max-w-sm overflow-hidden md:w-auto"
              >
                <Toast {...item} onDismiss={() => dismiss(item.id)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside a ToastProvider");
  return context;
}
