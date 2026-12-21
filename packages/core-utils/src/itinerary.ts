import polyline from "@mapbox/polyline";
import {
  AppliedFareProduct,
  Company,
  Config,
  Currency,
  ElevationProfile,
  ElevationProfileComponent,
  FareProduct,
  FlexBookingInfo,
  Itinerary,
  ItineraryOnlyLegsRequired,
  LatLngArray,
  Leg,
  MassUnitOption,
  Money,
  Place,
  Step,
  Stop,
  TncFare
} from "@opentripplanner/types";
import turfAlong from "@turf/along";
import { IntlShape } from "react-intl";

// All OTP transit modes
export const transitModes = [
  "AIRPLANE",
  "BUS",
  "CABLE_CAR",
  "FERRY",
  "FUNICULAR",
  "GONDOLA",
  "MONORAIL",
  "RAIL",
  "SUBWAY",
  "TRAM",
  "TROLLEYBUS",
];

export const nonTransitModes = ["BICYCLE", "BICYCLE_PARKING", "BICYCLE_RENTAL", "CAR", "CAR_PARKING", "CAR_RENTAL", "FLEX", "SCOOTER_RENTAL", "WALK"]

/**
 * @param  {config} config OTP-RR configuration object
 * @return {Array}  List of all transit modes defined in config; otherwise default mode list
 */

export function getTransitModes(config: Config): string[] {
  if (!config || !config.modes || !config.modes.transitModes)
    return transitModes;

  return config.modes.transitModes.map(tm =>
    typeof tm !== "string" ? tm.mode : tm
  );
}

export function isTransitLeg(leg: Leg): boolean {
  return leg.transitLeg;
}

/**
 * Timing for an itinerary summary. In transit-only mode, include everything
 * from the first boarding to the final alighting, including transfers and waits.
 * Trips without transit retain their full-journey timing. The itinerary and its
 * legs are never modified.
 */
export function getItinerarySummaryTiming(
  itinerary: Itinerary,
  transitOnly = false
): Pick<Itinerary, "startTime" | "endTime" | "duration" | "walkTime" | "legs"> {
  if (!transitOnly) return itinerary;

  const firstTransitIndex = itinerary.legs.findIndex(isTransitLeg);
  if (firstTransitIndex === -1) return itinerary;

  // TODO: itinerary.legs.findLast
  const lastTransitIndex = itinerary.legs.reduce(
    (lastIndex, leg, index) => (isTransitLeg(leg) ? index : lastIndex),
    firstTransitIndex
  );
  const legs = itinerary.legs.slice(firstTransitIndex, lastTransitIndex + 1);
  const startTime = new Date(legs[0].startTime).getTime();
  const endTime = legs[legs.length - 1].endTime;

  return {
    startTime,
    endTime,
    duration: (endTime - startTime) / 1000,
    walkTime: legs.reduce(
      (seconds, leg) =>
        seconds + (leg.mode.startsWith("WALK") ? leg.duration : 0),
      0
    ),
    legs
  };
}

export function isTransit(mode: string): boolean {
  return transitModes.includes(mode) || mode === "TRANSIT";
}

/**
 * Returns true if the leg pickup rules enabled which require
 * calling ahead for the service to run. "mustPhone" is the only
 * property which encodes this info.
 */
export function isReservationRequired(leg: Leg): boolean {
  return leg?.boardRule === "mustPhone" || leg?.alightRule === "mustPhone";
}
/**
 * Returns true if a user must ask the driver to let the user off
 * or if the user must flag the driver down for pickup.
 * "coordinateWithDriver" in board/alight rule encodes this info.
 */
export function isCoordinationRequired(leg: Leg): boolean {
  return (
    leg?.boardRule === "coordinateWithDriver" ||
    leg?.alightRule === "coordinateWithDriver"
  );
}

export function containsGeometry(place: Place): boolean {
  return (
    place?.stop?.geometries !== null && place?.stop?.geometries !== undefined
  );
}
export function endsWithGeometry(leg: Leg): boolean {
  return containsGeometry(leg?.to);
}
export function startsWithGeometry(leg: Leg): boolean {
  return containsGeometry(leg?.from);
}
export function legContainsGeometry(leg: Leg): boolean {
  return endsWithGeometry(leg) || startsWithGeometry(leg);
}
export function isAdvanceBookingRequired(info?: FlexBookingInfo): boolean {
  const daysPrior = info?.latestBookingTime?.daysPrior;
  return typeof daysPrior === "number" && daysPrior > 0;
}
export function legDropoffRequiresAdvanceBooking(leg: Leg): boolean {
  return isAdvanceBookingRequired(leg.dropOffBookingInfo);
}

/**
 * The two rules checked by the above two functions are the only values
 * returned by OTP when a leg is a flex leg.
 */
export function isFlex(leg: Leg): boolean {
  return (
    leg?.stopCalls?.some(call =>
      // Flex calls are "Location" or "LocationGroup"
      // eslint-disable-next-line no-underscore-dangle
      call?.stopLocation?.__typename.startsWith("Location")
    ) || false
  );
}

// alpha-only comment
export function isRideshareLeg(leg: Leg): boolean {
  return !!leg.rideHailingEstimate?.provider?.id;
}

export function isWalk(mode: string): boolean {
  if (!mode) return false;

  return mode === "WALK";
}

export function isBicycle(mode: string): boolean {
  if (!mode) return false;

  return mode === "BICYCLE";
}

export function isBicycleRent(mode: string): boolean {
  if (!mode) return false;

  return mode === "BICYCLE_RENT";
}

export function isCar(mode: string): boolean {
  if (!mode) return false;
  return mode.startsWith("CAR");
}

export function isMicromobility(mode: string): boolean {
  if (!mode) return false;
  return mode.startsWith("MICROMOBILITY") || mode.startsWith("SCOOTER");
}

export function isAccessMode(mode: string): boolean {
  return (
    isWalk(mode) ||
    isBicycle(mode) ||
    isBicycleRent(mode) ||
    isCar(mode) ||
    isMicromobility(mode)
  );
}

/**
 * @param  {string}  modesStr a comma-separated list of OTP modes
 * @return {boolean} whether any of the modes are transit modes
 */
export function hasTransit(modesStr: string): boolean {
  return modesStr.split(",").some(mode => isTransit(mode));
}

/**
 * @param  {string}  modesStr a comma-separated list of OTP modes
 * @return {boolean} whether any of the modes are car-based modes
 */
export function hasCar(modesStr: string): boolean {
  return modesStr.split(",").some(mode => isCar(mode));
}

/**
 * @param  {string}  modesStr a comma-separated list of OTP modes
 * @return {boolean} whether any of the modes are bicycle-based modes
 */
export function hasBike(modesStr: string): boolean {
  return modesStr
    .split(",")
    .some(mode => isBicycle(mode) || isBicycleRent(mode));
}

/**
 * @param  {string}  modesStr a comma-separated list of OTP modes
 * @return {boolean} whether any of the modes are micromobility-based modes
 */
export function hasMicromobility(modesStr: string): boolean {
  return modesStr.split(",").some(mode => isMicromobility(mode));
}

/**
 * @param  {string}  modesStr a comma-separated list of OTP modes
 * @return {boolean} whether any of the modes is a hailing mode
 */
export function hasHail(modesStr: string): boolean {
  return modesStr.split(",").some(mode => mode.indexOf("_HAIL") > -1);
}

/**
 * @param  {string}  modesStr a comma-separated list of OTP modes
 * @return {boolean} whether any of the modes is a rental mode
 */
export function hasRental(modesStr: string): boolean {
  return modesStr.split(",").some(mode => mode.indexOf("_RENT") > -1);
}

export function getMapColor(mode: string): string {
  // @ts-expect-error this is not typed
  mode = mode || this.get("mode");
  if (mode === "WALK") return "#444";
  if (mode === "BICYCLE") return "#0073e5";
  if (mode === "SUBWAY") return "#e60000";
  if (mode === "RAIL") return "#b00";
  if (mode === "BUS") return "#080";
  if (mode === "TROLLEYBUS") return "#080";
  if (mode === "TRAM") return "#800";
  if (mode === "FERRY") return "#008";
  if (mode === "CAR") return "#444";
  if (mode === "MICROMOBILITY" || mode === "SCOOTER") return "#f5a729";
  return "#aaa";
}

export function toSentenceCase(str: string): string {
  if (str == null) {
    return "";
  }
  str = String(str);
  return str.charAt(0).toUpperCase() + str.substr(1).toLowerCase();
}

/**
 * Derive the company string based on mode and network associated with leg.
 */
export function getCompanyFromLeg(leg?: Leg): string | null {
  if (!leg) return null;
  const {
    from,
    mode,
    rentedBike,
    rentedCar,
    rentedVehicle,
    rideHailingEstimate
  } = leg;

  const firstNetwork =
    Array.isArray(from.networks) && from.networks.length > 0
      ? from.networks[0]
      : null;

  if (mode === "CAR" && rentedCar) {
    return firstNetwork;
  }
  if (mode === "CAR" && rideHailingEstimate) {
    return rideHailingEstimate.provider.id;
  }
  if (mode === "BICYCLE" && rentedBike) {
    return firstNetwork;
  }
  if (from.rentalVehicle) {
    return from.rentalVehicle.rentalNetwork.networkId;
  }
  if (from.vehicleRentalStation?.rentalNetwork) {
    return from.vehicleRentalStation.rentalNetwork.networkId;
  }
  if ((mode === "MICROMOBILITY" || mode === "SCOOTER") && rentedVehicle) {
    return firstNetwork;
  }
  return null;
}

export function getItineraryBounds(
  itinerary: ItineraryOnlyLegsRequired
): LatLngArray[] {
  const coords: LatLngArray[] = [];
  itinerary.legs.forEach(leg => {
    const legCoords = polyline
      .toGeoJSON(leg.legGeometry.points)
      .coordinates.map((c): LatLngArray => [c[1], c[0]]);
    coords.push(...legCoords);
  });
  return coords;
}

/**
 * Return a coords object that encloses the given leg's geometry.
 */
export function getLegBounds(leg: Leg): number[][] {
  const coords = polyline
    .toGeoJSON(leg.legGeometry.points)
    .coordinates.map(c => [c[1], c[0]]);

  // in certain cases, there might be zero-length coordinates in the leg
  // geometry. In these cases, build us an array of coordinates using the from
  // and to data of the leg.
  if (coords.length === 0) {
    coords.push([leg.from.lat, leg.from.lon], [leg.to.lat, leg.to.lon]);
  }
  return coords;
}

/* Returns an interpolated lat-lon at a specified distance along a leg */
export function legLocationAtDistance(
  leg: Leg,
  distance: number
): LatLngArray | undefined | null {
  if (!leg.legGeometry) return undefined;

  try {
    const line = polyline.toGeoJSON(leg.legGeometry.points);
    const pt = turfAlong(line, distance, { units: "meters" });
    const coords = pt?.geometry?.coordinates;
    return [coords[1], coords[0]];
  } catch {
    // This is designed to catch the toGeoJSON from throwing if the geometry is not in the correct format
  }

  return null;
}

/**
 * Returns an interpolated elevation at a specified distance along a leg
 * @param points - The points of the elevation profile. Each point is a tuple of [distance, elevation].
 * @param distance - The distance along the leg to interpolate the elevation at
 * @returns The interpolated elevation at the specified distance
 */

export function legElevationAtDistance(
  points: [number, number][],
  distance: number
): number | undefined {
  const elevation = points.reduce<number | undefined>((acc, point, index) => {
    const prevPoint = points[index - 1];
    // at the first index there is no previous point
    if (!prevPoint) return acc;
    const [pointDistance, pointElevation] = point;
    const [prevPointDistance, prevPointElevation] = prevPoint;
    if (distance >= prevPointDistance && distance <= pointDistance) {
      return (
        prevPointElevation +
        ((pointElevation - prevPointElevation) *
          (distance - prevPointDistance)) /
        (pointDistance - prevPointDistance)
      );
    }
    return acc;
  }, undefined);
  if (elevation === undefined) {
    console.warn("Elevation value does not exist for distance.", distance);
    return undefined;
  }
  return elevation;
}

export function mapOldElevationComponentToNew(oldElev: {
  first: number;
  second: number;
}): ElevationProfileComponent {
  return {
    distance: oldElev.first,
    elevation: oldElev.second
  };
}

// Iterate through the steps, building the array of elevation points and
// keeping track of the minimum and maximum elevations reached
export function getElevationProfile(
  steps: Step[],
  unitConversion = 1
): ElevationProfile {
  let minElev = 100000;
  let maxElev = -100000;
  let traversed = 0;
  let gain = 0;
  let loss = 0;
  let previous: ElevationProfileComponent | null = null;
  const points: [number, number][] = [];
  steps.forEach(step => {
    // Support for old REST response data (in step.elevation)
    const stepElevationProfile =
      step.elevationProfile ||
      (Array.isArray(step.elevation) &&
        step.elevation?.map<ElevationProfileComponent>(
          mapOldElevationComponentToNew
        ));

    if (!stepElevationProfile || stepElevationProfile.length === 0) {
      traversed += step.distance;
      return;
    }
    for (let i = 0; i < stepElevationProfile.length; i++) {
      const elev = stepElevationProfile[i];
      if (previous) {
        const diff = (elev.elevation - previous.elevation) * unitConversion;
        if (diff > 0) gain += diff;
        else loss += diff;
      }
      if (i === 0 && elev.distance !== 0) {
        // console.warn(`No elevation data available for step ${stepIndex}-${i} at beginning of segment`, elev)
      }
      const convertedElevation = elev.elevation * unitConversion;
      if (convertedElevation < minElev) minElev = convertedElevation;
      if (convertedElevation > maxElev) maxElev = convertedElevation;
      points.push([traversed + elev.distance, elev.elevation]);
      // Insert "filler" point if the last point in elevation profile does not
      // reach the full distance of the step.
      if (
        i === stepElevationProfile.length - 1 &&
        elev.distance !== step.distance
      ) {
        // points.push([traversed + step.distance, elev.second])
      }
      previous = elev;
    }
    traversed += step.distance;
  });
  return { maxElev, minElev, points, traversed, gain, loss };
}

/**
 * Uses canvas.measureText to compute and return the width of the given text of given font in pixels.
 *
 * @param {string} text The text to be rendered.
 * @param {string} font The css font descriptor that text is to be rendered with (e.g. "bold 14px verdana").
 *
 * @see https://stackoverflow.com/questions/118241/calculate-text-width-with-javascript/21015393#21015393
 */
export function getTextWidth(text: string, font = "22px Arial"): number {
  // Create custom type for function including reused canvas object
  type GetTextWidth = typeof getTextWidth & { canvas: HTMLCanvasElement };

  // reuse canvas object for better performance
  const canvas =
    (getTextWidth as GetTextWidth).canvas ||
    ((getTextWidth as GetTextWidth).canvas = document.createElement("canvas"));
  const context = canvas.getContext("2d");
  if (!context) return 0;
  context.font = font;
  const metrics = context.measureText(text);
  return metrics.width;
}

/**
 * Get the configured company object for the given network string if the company
 * has been defined in the provided companies array config.
 */
export function getCompanyForNetwork(
  networkString: string,
  companies: Company[] = []
): Company | undefined {
  const company = companies.find(co => co.id === networkString);
  if (!company) {
    console.warn(
      `No company found in config.yml that matches rented vehicle network: ${networkString}`,
      companies
    );
  }
  return company;
}

/**
 * Get a string label to display from a list of vehicle rental networks. Returns
 * empty string if no networks provided.
 *
 * @param  {Array<string>} networks  A list of network ids.
 * @param  {Array<object>}  [companies=[]] An optional list of the companies config.
 * @return {string}  A label for use in presentation on a website.
 */
export function getCompaniesLabelFromNetworks(
  networks?: string[] | string,
  companies: Company[] = []
): string {
  if (!networks) return "";
  return (Array.isArray(networks) ? networks : [networks])
    .map(network => getCompanyForNetwork(network, companies))
    .filter(co => !!co)
    .map(co => co.label)
    .join("/");
}

export function getTNCLocation(
  leg: Pick<Leg, "from" | "to">,
  type: "from" | "to"
): string {
  const location = leg[type];
  return `${location.lat.toFixed(5)},${location.lon.toFixed(5)}`;
}

export function calculatePhysicalActivity(
  itinerary: ItineraryOnlyLegsRequired
): {
  bikeDuration: number;
  caloriesBurned: number;
  walkDuration: number;
} {
  let walkDuration = 0;
  let bikeDuration = 0;
  itinerary.legs.forEach(leg => {
    if (leg.mode.startsWith("WALK")) walkDuration += leg.duration;
    if (leg.mode.startsWith("BICYCLE")) bikeDuration += leg.duration;
  });
  const caloriesBurned =
    (walkDuration / 3600) * 280 + (bikeDuration / 3600) * 290;
  return {
    bikeDuration,
    caloriesBurned,
    walkDuration
  };
}

/**
 * For an itinerary, calculates the TNC fares and returns an object with
 * these values and currency info.
 * It is assumed that the same currency is used for all TNC legs.
 */
export function calculateTncFares(
  itinerary: ItineraryOnlyLegsRequired
): TncFare {
  return itinerary.legs
    .filter(
      (
        leg
      ): leg is Leg & {
        rideHailingEstimate: NonNullable<Leg["rideHailingEstimate"]>;
      } => leg.mode === "CAR" && !!leg?.rideHailingEstimate
    )
    .reduce<TncFare>(
      (acc, leg) => {
        const { minPrice, maxPrice } = leg.rideHailingEstimate;
        return {
          // Assumes a single currency for entire itinerary.
          currencyCode: minPrice.currency.code,
          maxTNCFare: acc.maxTNCFare + maxPrice.amount,
          minTNCFare: acc.minTNCFare + minPrice.amount
        };
      },
      {
        currencyCode: null,
        maxTNCFare: 0,
        minTNCFare: 0
      }
    );
}

/**
 * Sources:
 * - https://www.itf-oecd.org/sites/default/files/docs/environmental-performance-new-mobility.pdf
 * - https://www.thrustcarbon.com/insights/how-to-calculate-emissions-from-a-ferry-journey
 * - https://www.itf-oecd.org/sites/default/files/life-cycle-assessment-calculations-2020.xlsx
 * Other values extrapolated.
 */
const CARBON_INTENSITY_DEFAULTS: Record<string, number> = {
  walk: 0.026,
  bicycle: 0.017,
  car: 0.162,
  tram: 0.066,
  trolleybus: 0.066,
  subway: 0.066,
  rail: 0.066,
  bus: 0.09,
  ferry: 0.082,
  cable_car: 0.021,
  gondola: 0.021,
  funicular: 0.066,
  transit: 0.066,
  leg_switch: 0,
  airplane: 0.382,
  micromobility: 0.095
};

/**
 * @param {itinerary} itinerary OTP trip itinierary, only legs is required.
 * @param {carbonIntensity} carbonIntensity carbon intensity by mode in grams/meter
 * @param {units} units units to be used in return value
 * @return Amount of carbon in chosen unit
 */
export function calculateEmissions(
  // This type makes all the properties from Itinerary optional except legs.
  itinerary: ItineraryOnlyLegsRequired,
  carbonIntensity: Record<string, number> = {},
  units?: MassUnitOption
): number {
  // Apply defaults for any values that we don't have.
  const carbonIntensityWithDefaults = {
    ...CARBON_INTENSITY_DEFAULTS,
    ...carbonIntensity
  };

  // Distance is in meters, totalCarbon is in grams
  const totalCarbon =
    itinerary?.legs?.reduce((total, leg) => {
      return (
        (leg.distance * carbonIntensityWithDefaults[leg.mode.toLowerCase()] ||
          0) + total
      );
    }, 0) || 0;

  switch (units) {
    case "ounce":
      return totalCarbon / 28.35;
    case "kilogram":
      return totalCarbon / 1000;
    case "pound":
      return totalCarbon / 454;
    case "gram":
    default:
      return totalCarbon;
  }
}

/**
 * Returns the user-facing stop code to display for a stop or place
 */
export function getDisplayedStopCode(
  placeOrStop: Place | Stop
): string | undefined {
  if ("stopId" in placeOrStop) {
    return placeOrStop?.stopCode ?? undefined;
  }
  if ("id" in placeOrStop) {
    return placeOrStop?.code ?? undefined;
  }
  return undefined;
}

/**
 * Removes the first part of the OTP standard scope (":"), if it is present.
 * @param item String that is potentially scoped with `:` character
 * @returns    descoped string
 */
export const descope = (item?: string | null): string | null | undefined => {
  if (!item) return item;
  const index = item.indexOf(":");
  return index === -1 ? item : item.substring(index + 1);
};

export type ExtendedMoney = Money & { originalAmount?: number };

export const zeroDollars = (currency: Currency): Money => ({
  amount: 0,
  currency
});

type FareProductWithPrice = FareProduct & { price: Money };

/**
 * Extracts useful data from the fare products on a leg, such as the leg cost and transfer info.
 * @param leg                Leg with Fares v2 information
 * @param mediumId           Desired medium ID to calculate fare for
 * @param riderCategoryId    Desire rider category to calculate fare for
 * @param seenFareIds        Fare IDs used on previous legs. Used to detect transfer discounts.
 * @returns                  Object containing price as well as transfer/dependent
 *                           fare information. `AppliedFareProduct` should contain
 *                           all the information needed, but the other fields are kept to
 *                           make the transition to Fares V2 less jarring.
 */
export function getLegCost(
  leg: Leg,
  mediumId?: string | null,
  riderCategoryId?: string | null,
  seenFareIds?: string[] | null
): {
  alternateFareProducts?: AppliedFareProduct[];
  appliedFareProduct?: AppliedFareProduct;
  isDependent?: boolean;
  price?: Money;
  productUseId?: string;
} {
  if (!leg.fareProducts) return { price: undefined };
  const relevantFareProducts = leg.fareProducts
    .filter(({ product }) => {
      // riderCategory and medium can be specifically defined as null to handle
      // generic GTFS based fares from OTP when there is no fare model

      // Remove (optional) agency scoping
      const productRiderCategoryId =
        descope(product?.riderCategory?.id) ||
        product?.riderCategory?.id ||
        null;

      const productMediaId =
        descope(product?.medium?.id) || product?.medium?.id || null;

      return (
        productRiderCategoryId === riderCategoryId &&
        productMediaId === mediumId &&
        // Make sure there's a price
        // Some fare products don't have a price at all.
        product?.price
      );
    })
    // Make sure there's a price
    // Some fare products don't have a price at all.
    .filter(
      (fare): fare is { id: string; product: FareProductWithPrice } =>
        fare.product?.price !== undefined
    )
    .map(fare => {
      const alreadySeen = !!seenFareIds && seenFareIds?.indexOf(fare.id) > -1;
      return {
        id: fare.id,
        product: {
          ...fare.product,
          legPrice:
            alreadySeen && fare.product.price
              ? zeroDollars(fare.product.price.currency)
              : fare.product.price
        } as AppliedFareProduct
      };
    })
    .sort((a, b) => a.product?.legPrice?.amount - b.product?.legPrice?.amount);

  // Return the cheapest, but include other matches as well
  const cheapestRelevantFareProduct = relevantFareProducts[0];

  // TODO: return one object here instead of dumbing it down?
  return {
    alternateFareProducts: relevantFareProducts.splice(1).map(fp => fp.product),
    appliedFareProduct: cheapestRelevantFareProduct?.product,
    isDependent:
      // eslint-disable-next-line no-underscore-dangle
      cheapestRelevantFareProduct?.product.__typename ===
      "DependentFareProduct",
    price: cheapestRelevantFareProduct?.product.legPrice,
    productUseId: cheapestRelevantFareProduct?.id
  };
}

/**
 * Returns the total itinerary cost for a given set of legs.
 * @param legs Itinerary legs with fare products (must have used getLegsWithFares)
 * @param category Rider category (youth, regular, senior)
 * @param container Fare container (cash, electronic)
 * @param seenFareIds List of fare product IDs that have already been seen on prev legs.
 * @param nulledTotalFareOnAnyMissingFare If this is set to true, the total fare
 * will be null if *any* fare is missing. If false, the total will be the total
 * fare with the missing fares ignored.
 * @returns Money object for the total itinerary cost.
 */
export function getItineraryCost(
  legs: Leg[],
  mediumId?: string | (string | null)[] | null,
  riderCategoryId?: string | (string | null)[] | null,
  nulledTotalFareOnAnyMissingFare = false
): Money | undefined {
  if (Array.isArray(mediumId) || Array.isArray(riderCategoryId)) {
    // TODO: Better input type handling
    if (Array.isArray(mediumId) && Array.isArray(riderCategoryId)) {
      if (mediumId.length !== riderCategoryId.length) {
        console.warn(
          "Invalid input types, only using first item. medium id list and rider category list must have same number of items"
        );
        return getItineraryCost(legs, mediumId[0], riderCategoryId[0]);
      }

      const total = mediumId.reduce<Money>(
        (acc, currentMediumId, index) => {
          const newCost = getItineraryCost(
            legs,
            currentMediumId,
            riderCategoryId[index]
          );
          if (!newCost) return acc;

          return {
            amount: acc.amount + (newCost.amount || 0),
            currency:
              acc.currency.code !== ""
                ? acc.currency
                : newCost.currency ?? acc.currency
          };
        },
        { amount: 0, currency: { code: "", digits: 0 } }
      );

      if (!total.currency?.code) return undefined;
      return total;
    }
    console.warn(
      "Invalid input types, only using first item. medium id list and rider category list must have same number of items"
    );
    return undefined;
  }

  const legCosts = legs
    // Only legs with fares (no walking legs)
    .filter(leg => leg.fareProducts?.length && leg.fareProducts.length > 0)
    // Get the leg cost object of each leg
    .reduce<{ seenIds: string[]; legCosts: AppliedFareProduct[] }>(
      (acc, leg) => {
        // getLegCost handles filtering out duplicate use IDs
        // One fare product can be used on multiple legs,
        // and we don't want to count it more than once.
        // Use an object keyed by productUseId to deduplicate, then extract prices
        const { appliedFareProduct, productUseId } = getLegCost(
          leg,
          mediumId,
          riderCategoryId,
          acc.seenIds
        );
        if (!appliedFareProduct) return acc;
        if (!productUseId) return acc;
        return {
          legCosts: [...acc.legCosts, appliedFareProduct],
          seenIds: [...acc.seenIds, productUseId]
        };
      },
      { seenIds: [], legCosts: [] }
    )
    .legCosts.map(lc => lc.legPrice);

  if (
    nulledTotalFareOnAnyMissingFare &&
    legs.filter(l => l.transitLeg).length !== legCosts.length
  ) {
    return undefined;
  }

  if (legCosts.length === 0) return undefined;
  // Calculate the total
  return legCosts.reduce<Money>(
    (prev, cur) => ({
      amount: prev.amount + cur?.amount || 0,
      currency: prev.currency.code !== "" ? prev.currency : cur.currency
    }),
    // eslint-disable-next-line prettier/prettier -- old eslint doesn't know satisfies
    { amount: 0, currency: { code: "", digits: 0 } satisfies Currency }
  );
}

const pickupDropoffTypeToOtp1 = (otp2Type: string): string | null => {
  switch (otp2Type) {
    case "COORDINATE_WITH_DRIVER":
      return "coordinateWithDriver";
    case "CALL_AGENCY":
      return "mustPhone";
    case "SCHEDULED":
      return "scheduled";
    case "NONE":
      return "none";
    default:
      return null;
  }
};

export const convertGraphQLResponseToLegacy = (leg: any): Leg => ({
  ...leg,
  agencyBrandingUrl: leg.agency?.url,
  agencyId: leg.agency?.id,
  agencyName: leg.agency?.name,
  agencyUrl: leg.agency?.url,
  alightRule: pickupDropoffTypeToOtp1(leg.dropoffType),
  boardRule: pickupDropoffTypeToOtp1(leg.pickupType),
  bookingRuleInfo: {
    dropOff: leg?.dropOffBookingInfo || {},
    pickUp: leg?.pickupBookingInfo || {}
  },
  dropOffBookingInfo: {
    latestBookingTime: leg.dropOffBookingInfo
  },
  from: {
    ...leg.from,
    stopCode: leg.from.stop?.code,
    stopId: leg.from.stop?.gtfsId
  },
  route: leg.route?.shortName,
  routeColor: leg.route?.color,
  routeId: leg.route?.gtfsId,
  routeLongName: leg.route?.longName,
  routeShortName: leg.route?.shortName,
  routeTextColor: leg.route?.textColor,
  to: {
    ...leg.to,
    stopCode: leg.to.stop?.code,
    stopId: leg.to.stop?.gtfsId
  },
  tripHeadsign: leg.trip?.tripHeadsign,
  tripId: leg.trip?.gtfsId
});

const formatTripShortName = (intl: IntlShape, routeName: string, tripShortName: string) => (
  intl.formatMessage(
    {
      description: "Route name with trip short name added",
      id: "otpUi.coreUtils.legRouteName.withTripShortName"
    },
    {
      routeName,
      tripShortName
    }
  )
)

/** Extracts the route number for a leg returned from OTP1 or OTP2. If an intl object is provided,
 * will attempt to append the trip short name to the result if one exists. */
export const getLegRouteShortName = (
  leg: Pick<Leg, "route" | "routeShortName" | "trip">,
  intl?: IntlShape
): string | undefined => {
  const { route, routeShortName, trip } = leg;
  // typeof route === "object" denotes newer OTP2 responses. routeShortName and route as string is OTP1.
  const routeName = typeof route === "object"
    ? route?.shortName
    : routeShortName || route;
  // if there's a trip short name present, add it to the route name result
  if (intl && routeName && trip?.tripShortName) return formatTripShortName(intl, routeName, trip.tripShortName);
  return routeName;
};

/** Extract the route long name for a leg returned from OTP1 or OTP2. If an intl object is provided,
 * will attempt to append the trip short name to the result if one exists. */
export const getLegRouteLongName = (
  leg: Pick<Leg, "route" | "routeLongName" | "trip">,
  intl?: IntlShape
): string | undefined => {
  const { route, routeLongName, trip } = leg;
  // typeof route === "object" denotes newer OTP2 responses. routeLongName is OTP1.
  const routeName = typeof route === "object" ? route?.longName : routeLongName;
  // if there's a trip short name present, add it to the route name result
  if (intl && routeName && trip?.tripShortName) return formatTripShortName(intl, routeName, trip.tripShortName);
  return routeName;
};

/**
 * Returns the route short name, or the route long name if no short name is provided.
 * This happens with Seattle area streetcars and ferries. If an intl object is provided,
 * will attempt to append the trip short name to the result if one exists.
 */
export const getLegRouteName = (
  leg: Pick<Leg, "route" | "routeLongName" | "routeShortName" | "trip">,
  intl?: IntlShape
): string | undefined => {
  return getLegRouteShortName(leg, intl) || getLegRouteLongName(leg, intl);
};
