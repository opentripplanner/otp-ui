import { UnitSystem } from "@opentripplanner/types";

export interface DistanceParams {
  unit: "meter" | "kilometer" | "foot" | "mile";
  value: number;
}

function roundToOneDecimalPlace(number: number): number {
  return Math.round(number * 10) / 10;
}

export function getImperialParams(meters: number): DistanceParams {
  const feet = Math.round(meters * 3.28084);
  // Compare after rounding so that e.g. 527.9 ft shows as 0.1 miles, not 528 feet.
  return feet < 528
    ? {
        unit: "foot",
        value: feet
      }
    : {
        unit: "mile",
        value: roundToOneDecimalPlace(feet / 5280)
      };
}

export function getMetricParams(meters: number): DistanceParams {
  const km = meters / 1000;
  // Compare after rounding so that e.g. 999.6 m shows as 1 km, not 1000 m.
  return Math.round(meters) >= 1000
    ? {
        unit: "kilometer",
        value:
          km > 100
            ? // 100 km and over
              Math.round(km)
            : // 1.1 km => 99.9 km
              roundToOneDecimalPlace(km)
      }
    : {
        unit: "meter",
        value: Math.round(meters)
      };
}

/**
 * Determines whether a unit system value is imperial or metric.
 */
export const isImperial = (units?: UnitSystem): boolean => units === "imperial";
