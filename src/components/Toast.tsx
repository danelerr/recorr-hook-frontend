import { useEffect } from "react";
import { Alert } from "@heroui/react";

interface ToastProps {
  show: boolean;
  message: string;
  type?: "success" | "error" | "info";
  duration?: number;
  onHide: () => void;
}

export function Toast({ show, message, type = "success", duration = 3000, onHide }: ToastProps) {
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        onHide();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [show, duration, onHide]);

  if (!show) return null;

  const colors = {
    success: "success",
    error: "danger",
    info: "accent",
  } as const;

  return (
    <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-top-2">
      <Alert color={colors[type]} className="min-w-[300px]">
        {message}
      </Alert>
    </div>
  );
}
