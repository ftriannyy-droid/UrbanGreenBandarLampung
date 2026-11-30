"use client";

import dynamic from "next/dynamic";
import type { LeafletMapProps } from "./LeafletMapInner";
import { Skeleton } from "./ui";

const DynamicLeafletMap = dynamic(() => import("./LeafletMapInner"), {
  ssr: false,
  loading: () => (
    <Skeleton className="h-[420px] w-full rounded-xl border border-line" />
  ),
});

export function RthMap(props: LeafletMapProps) {
  return <DynamicLeafletMap {...props} />;
}

