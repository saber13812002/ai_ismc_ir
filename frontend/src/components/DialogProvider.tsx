"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

interface PromptOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  placeholder?: string;
  /** مقدار پیش‌فرض فیلد ورودی */
  initialValue?: string;
  danger?: boolean;
}

interface DialogContextType {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  prompt: (options: PromptOptions) => Promise<string | null>;
}

const DialogContext = createContext<DialogContextType | undefined>(undefined);

type DialogState =
  | { kind: "confirm"; options: ConfirmOptions; resolve: (v: boolean) => void }
  | {
      kind: "prompt";
      options: PromptOptions;
      resolve: (v: string | null) => void;
    }
  | null;

/**
 * ارائه‌دهنده دیالوگ‌های سفارشی (تأیید و دریافت متن)
 * به جای confirm/alert/prompt مرورگر.
 */
export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const [inputValue, setInputValue] = useState("");

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setDialog({ kind: "confirm", options, resolve });
      }),
    []
  );

  const prompt = useCallback(
    (options: PromptOptions) =>
      new Promise<string | null>((resolve) => {
        setInputValue(options.initialValue || "");
        setDialog({ kind: "prompt", options, resolve });
      }),
    []
  );

  const close = (result: boolean | string | null) => {
    if (!dialog) return;
    if (dialog.kind === "confirm") {
      dialog.resolve(result as boolean);
    } else {
      dialog.resolve(result as string | null);
    }
    setDialog(null);
    setInputValue("");
  };

  return (
    <DialogContext.Provider value={{ confirm, prompt }}>
      {children}

      <AnimatePresence>
        {dialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/50 flex items-center justify-center p-4"
            onClick={() => close(dialog.kind === "confirm" ? false : null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="p-6">
                {dialog.options.title && (
                  <h3 className="font-bold text-gray-800 text-lg mb-2">
                    {dialog.options.title}
                  </h3>
                )}
                <p className="text-gray-600 text-sm leading-7">
                  {dialog.options.message}
                </p>

                {dialog.kind === "prompt" && (
                  <input
                    autoFocus
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={dialog.options.placeholder}
                    className="mt-4 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        close(inputValue.trim() || null);
                      }
                      if (e.key === "Escape") close(null);
                    }}
                  />
                )}
              </div>

              <div className="flex gap-2 px-6 pb-6">
                <button
                  type="button"
                  onClick={() =>
                    close(dialog.kind === "confirm" ? true : inputValue.trim() || null)
                  }
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    dialog.options.danger
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : "bg-blue-600 text-white hover:bg-blue-700"
                  }`}
                >
                  {dialog.options.confirmText || "تأیید"}
                </button>
                <button
                  type="button"
                  onClick={() => close(dialog.kind === "confirm" ? false : null)}
                  className="flex-1 px-4 py-2 rounded-lg text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  {dialog.options.cancelText || "انصراف"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("useDialog باید داخل DialogProvider استفاده شود");
  return ctx;
}
