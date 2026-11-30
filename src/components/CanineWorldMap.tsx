"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, ShieldAlert, Stethoscope, Trees } from "lucide-react";
import { bi, type AppLang } from "@/modules/i18n/localization";

export interface MapMarkerItem {
  id: string;
  kind: "park" | "provider" | "lost";
  title: string;
  subtitle: string;
  city: string;
  lat: number;
  lng: number;
}

export function CanineWorldMap({ items, lang = "ar" }: { items: MapMarkerItem[]; lang?: AppLang }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const [filter, setFilter] = useState<"all" | "park" | "provider" | "lost">("all");
  const [mapError, setMapError] = useState(false);

  const visibleItems = items.filter((item) => filter === "all" || item.kind === filter);

  useEffect(() => {
    let active = true;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      try {
        const L = (await import("leaflet")).default;
        if (!active || !containerRef.current) return;

        const map = L.map(containerRef.current, {
          center: [24.7136, 46.6753],
          zoom: 5,
          scrollWheelZoom: false
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 18
        }).addTo(map);

        const group = L.layerGroup().addTo(map);
        mapRef.current = map;
        layerRef.current = group;
      } catch {
        setMapError(true);
      }
    }

    initMap();
    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    async function syncMarkers() {
      if (!layerRef.current || !mapRef.current) return;
      const L = (await import("leaflet")).default;
      const group = layerRef.current;
      group.clearLayers();

      const palette = {
        park: "#10b981",
        provider: "#f59e0b",
        lost: "#e11d48"
      } as const;

      for (const item of visibleItems) {
        const color = palette[item.kind];
        const marker = L.circleMarker([item.lat, item.lng], {
          radius: item.kind === "lost" ? 10 : 8,
          fillColor: color,
          color: "#ffffff",
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9
        });
        marker.bindPopup(
          `<div style="font-family: sans-serif; min-width: 160px;">
            <strong style="display:block; margin-bottom:4px;">${item.title}</strong>
            <span style="font-size:11px; color:#475569;">${item.city} · ${item.subtitle}</span>
          </div>`
        );
        marker.addTo(group);
      }
    }

    syncMarkers();
  }, [visibleItems]);

  async function focusMarker(item: MapMarkerItem) {
    if (mapRef.current) {
      mapRef.current.setView([item.lat, item.lng], 12, { animate: true });
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-black text-sm flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-amber-500" />
            <span>{bi(lang, "خريطة Canineverse التفاعلية الحية (OpenStreetMap مجانية 100%)", "Interactive Canineverse World Map (100% Free OpenStreetMap)")}</span>
          </h4>
          <p className="text-[11px] text-slate-500">
            {bi(lang, "تحديد الحدائق المسورة، مقدمي الخدمات الموثقين، وتنبيهات الكلاب المفقودة جغرافياً دون كشف بيانات التواصل.", "Geo-locate fenced parks, verified clinics/services, and anonymized lost-dog alert zones.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 font-bold">
          <button onClick={() => setFilter("all")} className={`px-3 py-1.5 rounded-xl border ${filter === "all" ? "bg-slate-900 text-white border-slate-900 dark:bg-amber-500 dark:border-amber-500" : "border-slate-200 dark:border-slate-700"}`}>
            {bi(lang, "الكل", "All")} ({items.length})
          </button>
          <button onClick={() => setFilter("park")} className={`px-3 py-1.5 rounded-xl border inline-flex items-center gap-1 ${filter === "park" ? "bg-emerald-600 text-white border-emerald-600" : "border-slate-200 dark:border-slate-700"}`}>
            <Trees className="w-3.5 h-3.5" /> {bi(lang, "حدائق", "Parks")}
          </button>
          <button onClick={() => setFilter("provider")} className={`px-3 py-1.5 rounded-xl border inline-flex items-center gap-1 ${filter === "provider" ? "bg-amber-500 text-white border-amber-500" : "border-slate-200 dark:border-slate-700"}`}>
            <Stethoscope className="w-3.5 h-3.5" /> {bi(lang, "عيادات وخدمات", "Services")}
          </button>
          <button onClick={() => setFilter("lost")} className={`px-3 py-1.5 rounded-xl border inline-flex items-center gap-1 ${filter === "lost" ? "bg-rose-600 text-white border-rose-600" : "border-slate-200 dark:border-slate-700"}`}>
            <ShieldAlert className="w-3.5 h-3.5" /> {bi(lang, "بلاغات مفقود", "Lost Alerts")}
          </button>
        </div>
      </div>

      {!mapError ? (
        <div ref={containerRef} className="w-full h-72 sm:h-80 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 z-10" />
      ) : (
        <div className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-800 text-center text-slate-500">
          {bi(lang, "تعذر تحميل خريطة التصفح — اعرض الإحداثيات في البطاقات أدناه.", "Map canvas unavailable — view coordinates below.")}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {visibleItems.map((item) => (
          <div
            key={item.id}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-amber-500 text-[11px] font-semibold flex items-center gap-1.5"
          >
            <button onClick={() => focusMarker(item)} className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  item.kind === "park" ? "bg-emerald-500" : item.kind === "provider" ? "bg-amber-500" : "bg-rose-600"
                }`}
              />
              <span>{item.title} ({item.city})</span>
            </button>
            <a
              href={`https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lng}#map=14/${item.lat}/${item.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              title="OpenStreetMap"
              className="text-amber-600 font-bold hover:underline"
            >
              ↗
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
