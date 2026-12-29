"use client";

import { useMemo } from "react";
import * as topojson from "topojson-client";
import worldData from "world-atlas/countries-110m.json";
import type { FeatureCollection, Geometry } from "geojson";
import {
  ChoroplethChart,
  ChoroplethFeatureComponent,
  ChoroplethGraticule,
  ChoroplethTooltip,
  type ChoroplethFeature,
  type ChoroplethFeatureProperties,
} from "@/components/charts/choropleth";

interface CountriesMapProps {
  countries: { country: string; count: number }[];
  countsByNumericId: Map<string, number>;
  maxCount: number;
  numericToIso2: Record<string, string>;
  getCountryFlag: (isoCode: string) => string;
  formatCountryName: (codeOrName: string) => string;
}

export function CountriesMap({
  countries,
  countsByNumericId,
  maxCount,
  numericToIso2,
  getCountryFlag,
  formatCountryName,
}: CountriesMapProps) {
  // Pre-process GeoJSON features once
  const geojson = useMemo(() => {
    return topojson.feature(
      worldData as unknown as Parameters<typeof topojson.feature>[0],
      (worldData as unknown as { objects: { countries: Parameters<typeof topojson.feature>[1] } }).objects.countries,
    ) as unknown as FeatureCollection<Geometry, ChoroplethFeatureProperties>;
  }, []);

  const getFeatureCount = (feature: ChoroplethFeature): number => {
    const numId = String(feature.id).padStart(3, "0");
    const count = countsByNumericId.get(numId);
    if (typeof count === "number") return count;

    const featureName = (feature.properties?.name || "").toLowerCase();
    for (const item of countries) {
      if (item.country.toLowerCase() === featureName) {
        return item.count;
      }
    }
    return 0;
  };

  const getFeatureColor = (feature: ChoroplethFeature): string => {
    const count = getFeatureCount(feature);
    if (!count || maxCount <= 0) {
      return "var(--lf-border-alpha)";
    }
    const ratio = count / maxCount;
    if (ratio > 0.75) return "var(--lf-ink)";
    if (ratio > 0.4) return "color-mix(in srgb, var(--lf-ink) 75%, transparent)";
    if (ratio > 0.15) return "color-mix(in srgb, var(--lf-ink) 50%, transparent)";
    return "color-mix(in srgb, var(--lf-ink) 25%, transparent)";
  };

  const getFeatureDisplayName = (feature: ChoroplethFeature): string => {
    const numId = String(feature.id).padStart(3, "0");
    const iso = numericToIso2[numId];
    const flag = iso ? getCountryFlag(iso) : "";
    const name = feature.properties?.name || (iso ? formatCountryName(iso) : `Region ${feature.id}`);
    return flag ? `${flag} ${name}` : name;
  };

  return (
    <div className="relative rounded-lg overflow-hidden border border-(--lf-border-alpha) bg-(--lf-bg)/40 p-2">
      <ChoroplethChart
        data={geojson}
        aspectRatio="16 / 9"
        zoomEnabled={true}
        zoomMin={0.8}
        zoomMax={5}
        className="w-full"
      >
        <ChoroplethGraticule
          stroke="var(--lf-border-alpha)"
          strokeWidth={0.5}
          step={[20, 20]}
        />
        <ChoroplethFeatureComponent
          stroke="var(--lf-border)"
          strokeWidth={0.5}
          getFeatureColor={getFeatureColor}
        />
        <ChoroplethTooltip
          getFeatureName={getFeatureDisplayName}
          getFeatureValue={(feature) => getFeatureCount(feature)}
          valueLabel="Visitors"
          className="bg-(--lf-bg) border border-(--lf-border) text-(--lf-ink) shadow-md rounded-lg text-xs"
        />
      </ChoroplethChart>
    </div>
  );
}
