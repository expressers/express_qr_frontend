import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { HeatmapPoint } from "@/service/api";

interface HeatmapMapProps {
  points: HeatmapPoint[];
  /** Rótulo acessível do mapa. */
  label: string;
  scansLabel: string;
  dark: boolean;
}

const ANGOLA: L.LatLngTuple = [-11.2, 17.9];

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

/**
 * Mapa de calor das leituras. Mapa base do OpenStreetMap em tons de cinzento (filtro CSS),
 * para acompanhar a paleta preto/branco da app; o calor são manchas desfocadas do cinzento ao
 * preto (ou ao branco no tema escuro). Cada local tem também um círculo com o número de leituras.
 */
function HeatmapMap({ points, label, scansLabel, dark }: HeatmapMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layers = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!container.current || map.current) return;
    const instance = L.map(container.current, {
      center: ANGOLA,
      zoom: 5,
      minZoom: 2,
      maxZoom: 12,
      scrollWheelZoom: false,
      worldCopyJump: true,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 12,
      className: "expressqr-tiles",
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · Localização: <a href="https://db-ip.com" target="_blank" rel="noreferrer">DB-IP</a>',
    }).addTo(instance);
    instance.attributionControl.setPrefix(false);
    map.current = instance;
    // Pane próprio com desfoque: círculos sobrepostos viram manchas de calor, sempre
    // alinhadas com o mapa (são camadas vectoriais normais do Leaflet).
    instance.createPane("heat").classList.add("expressqr-heat-pane");
    instance.getPane("heat")!.style.zIndex = "410";
    layers.current = L.layerGroup().addTo(instance);
    return () => {
      instance.remove();
      map.current = null;
      layers.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    const group = layers.current;
    if (!instance || !group) return;
    group.clearLayers();
    if (points.length === 0) return;
    // Espera pelo layout final do contentor (o mapa nasce dentro de um Suspense): senão a
    // camada de calor desenha-se com o tamanho antigo e fica deslocada.
    const frame = requestAnimationFrame(() => {
      const max = Math.max(...points.map((p) => p.count));
      // Escala de calor clássica: amarelo (poucas leituras) → laranja → vermelho (muitas).
      const hot = "#dc2626";
      const warm = "#f97316";
      const mild = "#facc15";
      const ink = dark ? "#fecaca" : "#991b1b";

      // Enquadra o país com mais leituras (zoom de saída mostra o resto do mundo).
      const byCountry = new Map<string, number>();
      for (const p of points) byCountry.set(p.country ?? "", (byCountry.get(p.country ?? "") ?? 0) + p.count);
      const topCountry = [...byCountry.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      const focus = points.filter((p) => (p.country ?? "") === topCountry);
      const bounds = L.latLngBounds((focus.length ? focus : points).map((p) => [p.lat, p.lng] as L.LatLngTuple));
      instance.invalidateSize();
      instance.fitBounds(bounds.pad(0.3), { maxZoom: 8, animate: false });

      const heatRenderer = L.svg({ pane: "heat", padding: 0.5 });
      for (const p of points) {
        const weight = Math.sqrt(p.count / max);
        L.circleMarker([p.lat, p.lng], {
          pane: "heat",
          renderer: heatRenderer,
          radius: 14 + 26 * weight,
          stroke: false,
          fillColor: weight > 0.66 ? hot : weight > 0.33 ? warm : mild,
          fillOpacity: 0.35 + 0.45 * weight,
          interactive: false,
        }).addTo(group);
      }

      for (const p of points) {
        const place = [p.city, p.region].filter(Boolean).join(" · ") || p.country || "—";
        L.circleMarker([p.lat, p.lng], {
          radius: 4 + 10 * Math.sqrt(p.count / max),
          color: ink,
          weight: 1.5,
          fillColor: hot,
          fillOpacity: 0.2,
        })
          .bindTooltip(`<strong>${escapeHtml(place)}</strong><br>${p.count} ${escapeHtml(scansLabel)}`, {
            direction: "top",
          })
          .addTo(group);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [points, dark, scansLabel]);

  return (
    <div
      ref={container}
      role="img"
      aria-label={label}
      className="expressqr-heatmap h-80 w-full overflow-hidden rounded-lg sm:h-[26rem]"
    />
  );
}

export default HeatmapMap;
