"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";

interface Toast {
  id: string;
  type: "success" | "error" | "info" | "warning";
  title: string;
  description?: string;
  icon?: React.ReactNode;
  isClosing?: boolean;
}

interface ToastContainerProps {
  toasts: Toast[];
}

const iconMap = {
  success: CheckCircleIcon,
  error: XCircleIcon,
  info: InformationCircleIcon,
  warning: ExclamationTriangleIcon,
};

const colorMap = {
  success: {
    border: "border-l-green-500",
    iconColor: "text-green-600 dark:text-green-400",
  },
  error: {
    border: "border-l-red-500",
    iconColor: "text-red-600 dark:text-red-400",
  },
  info: {
    border: "border-l-blue-500",
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  warning: {
    border: "border-l-yellow-500",
    iconColor: "text-yellow-600 dark:text-yellow-400",
  },
};

export default function ToastContainer({ toasts }: ToastContainerProps) {
  return (
    <div className="fixed bottom-8 right-8 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => {
        const Icon = toast.icon ? null : iconMap[toast.type];
        const colors = colorMap[toast.type];

        return (
          <div
            key={toast.id}
            className="pointer-events-auto"
            style={{
              animation: toast.isClosing
                ? "slideOutRight 0.3s ease-in forwards"
                : "slideInRight 0.3s ease-out forwards",
            }}
          >
            <Alert
              className={`dark:bg-gray-800 dark:border-gray-700 bg-white shadow-lg border-l-4 ${colors.border}`}
            >
              {toast.icon ? (
                <div className={colors.iconColor}>{toast.icon}</div>
              ) : (
                Icon && <Icon className={`h-4 w-4 ${colors.iconColor}`} />
              )}
              <AlertTitle className="dark:text-gray-100">
                {toast.title}
              </AlertTitle>
              {toast.description && (
                <AlertDescription className="dark:text-gray-300">
                  {toast.description}
                </AlertDescription>
              )}
            </Alert>
          </div>
        );
      })}
    </div>
  );
}
