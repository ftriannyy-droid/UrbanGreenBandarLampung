"use client";

import React, { useEffect, useState } from "react";
import { fetchHealth } from "@/lib/api";
import { Banner } from "./ui";

const DISMISS_KEY = "ug_demo_banner_dismissed";

export function DemoBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let active = true;
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") {
        return;
      }
    } catch {
      // Ignore storage errors
    }

    fetchHealth()
      .then((res) => {
        if (active && res.mode === "demo") {
          setShow(true);
        }
      })
      .catch(() => {
        // Ignore
      });

    return () => {
      active = false;
    };
  }, []);

  if (!show) return null;

  return (
    <Banner
      variant="info"
      onDismiss={() => {
        setShow(false);
        try {
          sessionStorage.setItem(DISMISS_KEY, "1");
        } catch {
          // Ignore
        }
      }}
    >
      Mode demo: data disimpan sementara. Hubungkan database PostgreSQL agar
      data permanen.
    </Banner>
  );
}

