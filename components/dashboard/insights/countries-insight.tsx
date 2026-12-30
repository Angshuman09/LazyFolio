"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { ZoomIn } from "lucide-react";

const CountriesMap = dynamic(
  () => import("./countries-map").then((m) => m.CountriesMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full aspect-16/9 rounded-lg border border-(--lf-border-alpha) bg-(--lf-border-alpha)/40 animate-pulse" />
    ),
  },
);

// ISO 3166-1 alpha-2 to numeric code (used by world-atlas)
const ISO2_TO_NUMERIC: Record<string, string> = {
  AF: "004", AL: "008", DZ: "012", AS: "016", AD: "020", AO: "024", AI: "660", AQ: "010", AG: "028", AR: "032",
  AM: "051", AW: "533", AU: "036", AT: "040", AZ: "031", BS: "044", BH: "048", BD: "050", BB: "052", BY: "112",
  BE: "056", BZ: "084", BJ: "204", BM: "060", BT: "064", BO: "068", BA: "070", BW: "072", BR: "076", BN: "096",
  BG: "100", BF: "854", BI: "108", KH: "116", CM: "120", CA: "124", CV: "132", KY: "136", CF: "140", TD: "148",
  CL: "152", CN: "156", CO: "170", KM: "174", CG: "178", CD: "180", CR: "188", CI: "384", HR: "191", CU: "192",
  CY: "196", CZ: "203", DK: "208", DJ: "262", DM: "212", DO: "214", EC: "218", EG: "818", SV: "222", GQ: "226",
  ER: "232", EE: "233", ET: "231", FJ: "242", FI: "246", FR: "250", GA: "266", GM: "270", GE: "268", DE: "276",
  GH: "288", GR: "300", GL: "304", GD: "308", GT: "320", GN: "324", GW: "624", GY: "328", HT: "332", HN: "340",
  HK: "344", HU: "348", IS: "352", IN: "356", ID: "360", IR: "364", IQ: "368", IE: "372", IL: "376", IT: "380",
  JM: "388", JP: "392", JO: "400", KZ: "398", KE: "404", KP: "408", KR: "410", KW: "414", KG: "417", LA: "418",
  LV: "428", LB: "422", LS: "426", LR: "430", LY: "434", LT: "440", LU: "442", MK: "807", MG: "450", MW: "454",
  MY: "458", MV: "462", ML: "466", MT: "470", MR: "478", MU: "480", MX: "484", MD: "498", MN: "496", ME: "499",
  MA: "504", MZ: "508", MM: "104", NA: "516", NP: "524", NL: "528", NZ: "554", NI: "558", NE: "562", NG: "566",
  NO: "578", OM: "512", PK: "586", PA: "591", PG: "598", PY: "600", PE: "604", PH: "608", PL: "616", PT: "620",
  PR: "630", QA: "634", RO: "642", RU: "643", RW: "646", SA: "682", SN: "686", RS: "688", SL: "694", SG: "702",
  SK: "703", SI: "705", SO: "706", ZA: "710", ES: "724", LK: "144", SD: "729", SR: "740", SE: "752", CH: "756",
  SY: "760", TW: "158", TJ: "762", TZ: "834", TH: "764", TL: "626", TG: "768", TT: "780", TN: "788", TR: "792",
  TM: "795", UG: "800", UA: "804", AE: "784", GB: "826", US: "840", UY: "858", UZ: "860", VE: "862", VN: "704",
  YE: "887", ZM: "894", ZW: "716"
};

// Numeric code to ISO-2
const NUMERIC_TO_ISO2: Record<string, string> = Object.entries(ISO2_TO_NUMERIC).reduce(
  (acc, [iso, num]) => {
    acc[String(num).padStart(3, "0")] = iso;
    return acc;
  },
  {} as Record<string, string>
);

function getCountryFlag(isoCode: string): string {
  if (!isoCode || isoCode.length !== 2) return "";
  const code = isoCode.toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}

const displayNames =
  typeof Intl !== "undefined" && Intl.DisplayNames
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

function formatCountryName(codeOrName: string): string {
  if (!codeOrName) return "Unknown";
  if (codeOrName.length === 2 && displayNames) {
    try {
      return displayNames.of(codeOrName.toUpperCase()) || codeOrName;
    } catch {
      return codeOrName;
    }
  }
  return codeOrName;
}

export interface CountriesInsightProps {
  countries: { country: string; count: number }[];
}

export function CountriesInsight({ countries }: CountriesInsightProps) {
  // Map of numeric ID -> visitor count
  const { countsByNumericId, maxCount } = useMemo(() => {
    const byNum = new Map<string, number>();
    let max = 0;

    for (const item of countries) {
      if (!item.country) continue;
      const upper = item.country.toUpperCase().trim();
      const num = ISO2_TO_NUMERIC[upper] || upper;
      const padNum = num.padStart(3, "0");

      byNum.set(padNum, (byNum.get(padNum) || 0) + item.count);
      if (item.count > max) max = item.count;
    }

    return { countsByNumericId: byNum, maxCount: max };
  }, [countries]);

  return (
    <div>
      {/* Title */}
      <div className="mb-4 font-sans-body text-[1.2rem] font-bold tracking-tight text-(--lf-ink)">
        Countries
      </div>

      {countries.length === 0 ? (
        <p className="text-[0.78rem] text-(--lf-dimmed) italic py-6 text-center">
          No visitors yet
        </p>
      ) : (
        /* Choropleth World Map */
        <div className="space-y-3">
          <CountriesMap
            countries={countries}
            countsByNumericId={countsByNumericId}
            maxCount={maxCount}
            numericToIso2={NUMERIC_TO_ISO2}
            getCountryFlag={getCountryFlag}
            formatCountryName={formatCountryName}
          />

          <div className="hidden sm:flex items-center gap-1 pt-1 text-[0.65rem] text-(--lf-dimmed)">
            <ZoomIn size={11} />
            <span>Scroll to zoom</span>
          </div>
        </div>
      )}
    </div>
  );
}
