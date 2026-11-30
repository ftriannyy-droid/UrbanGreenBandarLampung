"use client";

import React, { useEffect } from "react";
import { Check, Info, X } from "lucide-react";
import {
  CONDITION_LABEL,
  ReportStatus,
  RthCondition,
  STATUS_LABEL,
} from "@/lib/types";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-primary text-white hover:bg-primary-dark",
    secondary:
      "bg-white text-primary border border-line hover:bg-primary-tint hover:border-primary/40",
    danger: "bg-danger text-white hover:bg-red-800",
    ghost: "bg-transparent text-ink hover:bg-primary-tint hover:text-primary",
  };
  const sizes = {
    sm: "min-h-[40px] px-3 py-1.5 text-sm",
    md: "min-h-[44px] px-4 py-2 text-sm",
    lg: "min-h-[48px] px-6 py-3 text-base",
  };
  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function ConditionBadge({ condition }: { condition: RthCondition }) {
  const styles: Record<RthCondition, string> = {
    baik: "bg-[#E8F5E9] text-[#2E7D32] border-[#2E7D32]/20",
    sedang: "bg-[#FFF8E1] text-[#9A6700] border-[#F9A825]/40",
    rusak: "bg-[#FFEBEE] text-[#C00000] border-[#C00000]/20",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[condition]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          condition === "baik"
            ? "bg-[#2E7D32]"
            : condition === "sedang"
              ? "bg-[#F9A825]"
              : "bg-[#C00000]"
        }`}
      />
      {CONDITION_LABEL[condition]}
    </span>
  );
}

export function StatusBadge({ status }: { status: ReportStatus }) {
  const styles: Record<ReportStatus, string> = {
    baru: "bg-gray-100 text-gray-700 border-gray-300",
    terverifikasi: "bg-[#E3F2FD] text-[#1976D2] border-[#1976D2]/25",
    diproses: "bg-[#FFF8E1] text-[#9A6700] border-[#F9A825]/40",
    selesai: "bg-[#E8F5E9] text-[#2E7D32] border-[#2E7D32]/25",
    ditolak: "bg-[#FFEBEE] text-[#C00000] border-[#C00000]/25",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-line bg-white shadow-civic ${className}`}
    >
      {children}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md rounded-xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
          <h3 className="font-heading text-lg font-semibold text-ink">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-ink-muted hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function Skeleton({ className = "h-6 w-full" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-gray-200/80 ${className}`}
      aria-hidden="true"
    />
  );
}

const STEPPER_STEPS: Array<{ key: ReportStatus; label: string }> = [
  { key: "baru", label: "Baru" },
  { key: "terverifikasi", label: "Terverifikasi" },
  { key: "diproses", label: "Diproses" },
  { key: "selesai", label: "Selesai" },
];

export function Stepper({ status }: { status: ReportStatus }) {
  if (status === "ditolak") {
    return (
      <div className="rounded-xl border border-[#C00000]/30 bg-[#FFEBEE] px-4 py-3 text-sm font-medium text-[#C00000]">
        Status laporan: <strong>Ditolak</strong> — Silakan periksa catatan admin di bawah untuk keterangan lebih lanjut.
      </div>
    );
  }

  const currentIdx = STEPPER_STEPS.findIndex((s) => s.key === status);

  return (
    <div className="w-full py-2">
      <div className="grid grid-cols-4 gap-2">
        {STEPPER_STEPS.map((step, idx) => {
          const completed = idx < currentIdx || status === "selesai";
          const current = idx === currentIdx && status !== "selesai";
          return (
            <div key={step.key} className="flex flex-col items-center text-center">
              <div className="flex w-full items-center">
                <div
                  className={`h-1 flex-1 rounded-l ${
                    idx === 0
                      ? "bg-transparent"
                      : idx <= currentIdx
                        ? "bg-primary"
                        : "bg-gray-200"
                  }`}
                />
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors ${
                    completed
                      ? "border-primary bg-primary text-white"
                      : current
                        ? "border-primary bg-primary-tint text-primary"
                        : "border-gray-300 bg-white text-ink-muted"
                  }`}
                >
                  {completed ? <Check className="h-4 w-4" /> : idx + 1}
                </div>
                <div
                  className={`h-1 flex-1 rounded-r ${
                    idx === STEPPER_STEPS.length - 1
                      ? "bg-transparent"
                      : idx < currentIdx
                        ? "bg-primary"
                        : "bg-gray-200"
                  }`}
                />
              </div>
              <span
                className={`mt-2 text-xs font-medium ${
                  completed || current ? "text-primary" : "text-ink-muted"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Banner({
  children,
  onDismiss,
  variant = "info",
}: {
  children: React.ReactNode;
  onDismiss?: () => void;
  variant?: "info" | "warning";
}) {
  const colors =
    variant === "info"
      ? "bg-[#E3F2FD] text-[#0D47A1] border-[#1976D2]/25"
      : "bg-[#FFF8E1] text-[#7A5200] border-[#F9A825]/40";
  return (
    <div className={`border-b ${colors}`}>
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 sm:text-sm">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0" />
          <span>{children}</span>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup informasi"
            className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-white px-6 py-12 text-center">
      {icon && <div className="mb-3 text-primary/70">{icon}</div>}
      <h3 className="font-heading text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-ink-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

