"use client";

import { Toaster } from "sonner";
import { useTheme } from "next-themes";
import { Check, X, Info, AlertTriangle } from "lucide-react";

export function CustomToaster() {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      position="bottom-right"
      theme={resolvedTheme === "light" ? "light" : "dark"}
      gap={10}
      icons={{
        success: <Check className="h-3.5 w-3.5" strokeWidth={2.5} />,
        error: <X className="h-3.5 w-3.5" strokeWidth={2.5} />,
        info: <Info className="h-3.5 w-3.5" strokeWidth={2.5} />,
        warning: <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.5} />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group flex w-full sm:w-[356px] items-start gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3.5 font-sans text-foreground shadow-[0_8px_30px_rgba(0,0,0,0.18)] backdrop-blur-md",
          title: "text-[15px] font-semibold leading-snug",
          description: "mt-0.5 text-[13.5px] leading-snug text-muted-foreground",
          icon:
            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-input bg-muted text-foreground",
          error: "[&_[data-icon]]:text-red-400/90",
          actionButton:
            "ml-auto rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground",
          cancelButton:
            "ml-auto rounded-full border border-input px-3 py-1 text-xs font-semibold",
          closeButton: "border-border bg-card text-muted-foreground",
        },
      }}
    />
  );
}
