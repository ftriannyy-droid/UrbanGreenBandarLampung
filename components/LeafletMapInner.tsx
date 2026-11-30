"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import "leaflet/dist/leaflet.css";
import {
  CircleMarker,
  MapContainer,
  Polygon,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type { LeafletMouseEvent } from "leaflet";
import {
  BANDAR_LAMPUNG_CENTER,
  CONDITION_LABEL,
  Rth,
  RthCondition,
} from "@/lib/types";

const CONDITION_COLOR: Record<RthCondition, string> = {
  baik: "#2E7D32",
  sedang: "#F9A825",
  rusak: "#C00000",
};

export interface LeafletMapProps {
  rths?: Rth[];
  selectedRthId?: string | null;
  onSelectRth?: (rth: Rth) => void;
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  showPopups?: boolean;
  userLocation?: [number, number] | null;
  pickerPosition?: [number, number] | null;
  onPickPosition?: (lat: number, lng: number) => void;
  showLegend?: boolean;
}

function MapViewUpdater({
  center,
  zoom,
}: {
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();
  const prevCenterRef = useRef<string>("");

  useEffect(() => {
    const key = `${center[0].toFixed(5)},${center[1].toFixed(5)},${zoom}`;
    if (prevCenterRef.current !== key) {
      prevCenterRef.current = key;
      map.setView(center, zoom, { animate: true });
    }
  }, [center, zoom, map]);

  return null;
}

function PickerHandler({
  pickerPosition,
  onPickPosition,
}: {
  pickerPosition?: [number, number] | null;
  onPickPosition?: (lat: number, lng: number) => void;
}) {
  const isDraggingRef = useRef(false);

  const map = useMapEvents({
    click(e: LeafletMouseEvent) {
      if (onPickPosition) {
        onPickPosition(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    },
    mousemove(e: LeafletMouseEvent) {
      if (isDraggingRef.current && onPickPosition) {
        onPickPosition(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    },
    mouseup() {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        map.dragging.enable();
      }
    },
  });

  if (!pickerPosition) return null;

  return (
    <>
      <CircleMarker
        center={pickerPosition}
        radius={16}
        pathOptions={{
          color: "#1976D2",
          weight: 2,
          dashArray: "4 4",
          fillColor: "#1976D2",
          fillOpacity: 0.15,
        }}
      />
      <CircleMarker
        center={pickerPosition}
        radius={9}
        pathOptions={{
          color: "#FFFFFF",
          weight: 3,
          fillColor: "#1976D2",
          fillOpacity: 1,
        }}
        eventHandlers={{
          mousedown() {
            if (onPickPosition) {
              isDraggingRef.current = true;
              map.dragging.disable();
            }
          },
        }}
      >
        <Popup>
          <div className="text-xs font-medium text-ink">
            Titik Lokasi Terpilih
            <div className="mt-1 text-ink-muted">
              {pickerPosition[0].toFixed(5)}, {pickerPosition[1].toFixed(5)}
            </div>
          </div>
        </Popup>
      </CircleMarker>
    </>
  );
}

export default function LeafletMapInner({
  rths = [],
  selectedRthId = null,
  onSelectRth,
  center = BANDAR_LAMPUNG_CENTER,
  zoom = 13,
  heightClass = "h-[460px]",
  showPopups = true,
  userLocation = null,
  pickerPosition = null,
  onPickPosition,
  showLegend = false,
}: LeafletMapProps) {
  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-line ${heightClass}`}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewUpdater center={center} zoom={zoom} />

        {rths.map((rth) => {
          const color = CONDITION_COLOR[rth.condition];
          const isSelected = rth.id === selectedRthId;
          const polygonPositions =
            rth.boundary && rth.boundary.type === "Polygon"
              ? rth.boundary.coordinates.map((ring) =>
                  ring.map(([lng, lat]) => [lat, lng] as [number, number])
                )
              : null;

          return (
            <React.Fragment key={rth.id}>
              {polygonPositions && (
                <Polygon
                  positions={polygonPositions}
                  pathOptions={{
                    color,
                    weight: isSelected ? 3 : 2,
                    fillColor: color,
                    fillOpacity: isSelected ? 0.28 : 0.14,
                  }}
                  eventHandlers={{
                    click() {
                      onSelectRth?.(rth);
                    },
                  }}
                />
              )}

              <CircleMarker
                center={[rth.lat, rth.lng]}
                radius={isSelected ? 12 : 9}
                pathOptions={{
                  color: "#FFFFFF",
                  weight: isSelected ? 3 : 2,
                  fillColor: color,
                  fillOpacity: 0.95,
                }}
                eventHandlers={{
                  click() {
                    onSelectRth?.(rth);
                  },
                }}
              >
                {showPopups && (
                  <Popup>
                    <div className="min-w-[200px] space-y-2 p-0.5 font-sans">
                      <div>
                        <p className="font-heading text-sm font-semibold text-ink">
                          {rth.name}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {rth.category} · Kec. {rth.district_name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-medium">
                          Kondisi: {CONDITION_LABEL[rth.condition]}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <Link
                          href={`/rth/${rth.id}`}
                          className="inline-flex flex-1 items-center justify-center rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-primary-tint"
                        >
                          Lihat Detail
                        </Link>
                        <Link
                          href={`/lapor?rth=${rth.id}`}
                          className="inline-flex flex-1 items-center justify-center rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-white hover:bg-primary-dark"
                        >
                          Laporkan
                        </Link>
                      </div>
                    </div>
                  </Popup>
                )}
              </CircleMarker>
            </React.Fragment>
          );
        })}

        {userLocation && (
          <CircleMarker
            center={userLocation}
            radius={8}
            pathOptions={{
              color: "#FFFFFF",
              weight: 3,
              fillColor: "#1976D2",
              fillOpacity: 1,
            }}
          >
            <Popup>
              <span className="text-xs font-medium">Lokasi Anda</span>
            </Popup>
          </CircleMarker>
        )}

        {(pickerPosition || onPickPosition) && (
          <PickerHandler
            pickerPosition={pickerPosition}
            onPickPosition={onPickPosition}
          />
        )}
      </MapContainer>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-lg border border-line bg-white/95 px-3 py-2 shadow-sm backdrop-blur">
          <p className="mb-1 text-[11px] font-semibold text-ink">
            Legenda Kondisi RTH
          </p>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2E7D32]" />
              Baik
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F9A825]" />
              Sedang
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C00000]" />
              Rusak
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

