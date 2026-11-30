"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LogOut, ShieldCheck, User as UserIcon } from "lucide-react";
import { fetchMe, logoutUser } from "@/lib/api";
import { SafeUser } from "@/lib/types";
import { useToast } from "./Toast";

const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/peta", label: "Peta RTH" },
  { href: "/lapor", label: "Lapor" },
  { href: "/lacak", label: "Lacak" },
  { href: "/statistik", label: "Statistik" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  const loadUser = useCallback(async () => {
    try {
      const current = await fetchMe();
      setUser(current);
    } catch {
      setUser(null);
    } finally {
      setAuthLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [pathname, loadUser]);

  useEffect(() => {
    const handler = () => {
      loadUser();
    };
    window.addEventListener("ug-auth-changed", handler);
    return () => window.removeEventListener("ug-auth-changed", handler);
  }, [loadUser]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await logoutUser();
      setUser(null);
      window.dispatchEvent(new Event("ug-auth-changed"));
      showToast("Berhasil keluar dari akun.", "success");
      router.push("/");
    } catch {
      showToast("Gagal keluar dari akun.", "error");
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Image
            src="/logo-uti.png"
            alt="Logo Universitas Teknokrat Indonesia"
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 object-contain"
            priority
          />
          <span className="h-8 w-px bg-line" aria-hidden="true" />
          <div className="leading-tight">
            <span className="block font-heading text-lg font-bold text-primary">
              UrbanGreen
            </span>
            <span className="hidden text-[11px] font-medium text-ink-muted sm:block">
              Peta &amp; Pelaporan RTH Bandar Lampung
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`min-h-[44px] inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? "bg-primary-tint text-primary font-semibold"
                    : "text-ink hover:bg-gray-100"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />

          {!authLoaded ? (
            <span className="h-9 w-20 animate-pulse rounded-lg bg-gray-100" />
          ) : user ? (
            <div className="flex items-center gap-1.5">
              {user.role === "admin" ? (
                <Link
                  href="/admin"
                  className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    pathname.startsWith("/admin")
                      ? "bg-primary text-white"
                      : "bg-primary-tint text-primary hover:bg-primary hover:text-white"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </Link>
              ) : (
                <Link
                  href="/akun"
                  className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    pathname.startsWith("/akun")
                      ? "bg-primary text-white"
                      : "bg-primary-tint text-primary hover:bg-primary hover:text-white"
                  }`}
                >
                  <UserIcon className="h-4 w-4" />
                  Akun
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </div>
          ) : (
            <Link
              href="/masuk"
              className="min-h-[44px] inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Masuk
            </Link>
          )}
        </nav>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-line text-ink hover:bg-gray-100 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="border-t border-line bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[44px] flex items-center rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? "bg-primary-tint text-primary font-semibold"
                      : "text-ink hover:bg-gray-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="my-1 border-t border-line" />
            {user ? (
              <>
                <Link
                  href={user.role === "admin" ? "/admin" : "/akun"}
                  className="min-h-[44px] flex items-center gap-2 rounded-lg bg-primary-tint px-3 py-2 text-sm font-medium text-primary"
                >
                  {user.role === "admin" ? (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Panel Admin
                    </>
                  ) : (
                    <>
                      <UserIcon className="h-4 w-4" />
                      Akun ({user.name})
                    </>
                  )}
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/akun"
                    className="min-h-[44px] flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-ink hover:bg-gray-100"
                  >
                    <UserIcon className="h-4 w-4" />
                    Laporan Saya
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[44px] flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-danger hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar
                </button>
              </>
            ) : (
              <Link
                href="/masuk"
                className="min-h-[44px] flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
              >
                Masuk / Daftar
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

