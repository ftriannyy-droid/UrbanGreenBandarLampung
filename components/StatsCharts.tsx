"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StatsResponse } from "@/lib/types";
import { Card } from "./ui";

const CONDITION_COLORS: Record<string, string> = {
  baik: "#2E7D32",
  sedang: "#F9A825",
  rusak: "#C00000",
};

export function StatsCharts({ data }: { data: StatsResponse }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="font-heading text-base font-semibold text-ink">
          Tren Laporan 12 Bulan Terakhir
        </h3>
        <p className="mt-0.5 text-xs text-ink-muted">
          Perbandingan laporan masuk dan laporan selesai per bulan
        </p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.per_month}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E0E6E0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5F6B76" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#5F6B76" }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="total"
                name="Total Laporan"
                stroke="#1976D2"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="selesai"
                name="Selesai"
                stroke="#2E7D32"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="font-heading text-base font-semibold text-ink">
          RTH &amp; Laporan per Kecamatan
        </h3>
        <p className="mt-0.5 text-xs text-ink-muted">
          Distribusi sebaran RTH dan jumlah aduan di tiap kecamatan
        </p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.per_district}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E0E6E0" />
              <XAxis
                dataKey="district_name"
                tick={{ fontSize: 10, fill: "#5F6B76" }}
                interval={0}
                angle={-20}
                textAnchor="end"
                height={60}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#5F6B76" }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="rth_count" name="Jumlah RTH" fill="#2E7D32" radius={[4, 4, 0, 0]} />
              <Bar dataKey="report_count" name="Laporan" fill="#F9A825" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="font-heading text-base font-semibold text-ink">
          Distribusi Kondisi RTH
        </h3>
        <p className="mt-0.5 text-xs text-ink-muted">
          Proporsi RTH dengan kondisi Baik, Sedang, dan Rusak
        </p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data.condition_distribution}
                dataKey="count"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={3}
                label={({ name, value }) => `${name}: ${value}`}
              >
                {data.condition_distribution.map((entry) => (
                  <Cell
                    key={entry.condition}
                    fill={CONDITION_COLORS[entry.condition] ?? "#2E7D32"}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="font-heading text-base font-semibold text-ink">
          Laporan per Kategori Masalah
        </h3>
        <p className="mt-0.5 text-xs text-ink-muted">
          Jenis keluhan warga yang paling sering dilaporkan
        </p>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.per_category} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E0E6E0" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#5F6B76" }} />
              <YAxis
                type="category"
                dataKey="category"
                width={120}
                tick={{ fontSize: 11, fill: "#5F6B76" }}
              />
              <Tooltip />
              <Bar dataKey="count" name="Jumlah Laporan" fill="#1976D2" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

