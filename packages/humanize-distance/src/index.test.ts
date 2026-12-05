import { UnitSystem } from "@opentripplanner/types";
import * as h from ".";

describe("humanizeDistanceString", () => {
  const testCases = [
    {
      meters: 10,
      unitType: "metric"
    },
    {
      abbreviate: true,
      meters: 10
    }
  ];

  testCases.forEach(({ abbreviate, meters, unitType }) => {
    it(`${meters}m should output correct ${abbreviate ? "abbreviated" : ""} ${
      unitType === "metric" ? "metric" : "imperial"
    }`, () => {
      if (unitType === "metric") {
        expect(h.humanizeDistanceString(meters, true)).toMatchSnapshot();
      } else {
        expect(
          h.humanizeDistanceStringImperial(meters, abbreviate)
        ).toMatchSnapshot();
      }
    });
  });
});

describe("isImperial", () => {
  const testCases = [
    {
      imperialExpected: false,
      unitType: "metric"
    },
    {
      imperialExpected: false
    },
    {
      imperialExpected: true,
      unitType: "imperial"
    }
  ];

  testCases.forEach(({ imperialExpected, unitType }) => {
    it(`${unitType} should be ${
      imperialExpected ? "imperial" : "metric"
    }`, () => {
      expect(h.isImperial(unitType as UnitSystem)).toBe(imperialExpected);
    });
  });
});

describe("unit thresholds and plurals", () => {
  it("switches to km once meters round to 1000", () => {
    expect(h.humanizeDistanceStringMetric(999.4)).toBe("999 m");
    expect(h.humanizeDistanceStringMetric(999.6)).toBe("1 km");
    expect(h.humanizeDistanceStringMetric(1000)).toBe("1 km");
    expect(h.humanizeDistanceStringMetric(1000.4)).toBe("1 km");
  });

  it("switches to miles once feet round to 528", () => {
    expect(h.humanizeDistanceStringImperial(160.7)).toBe("527 feet");
    expect(h.humanizeDistanceStringImperial(160.9)).toBe("0.1 miles");
  });

  it("uses singular units for a value of 1 without intl", () => {
    expect(h.humanizeDistanceStringImperial(1609.3)).toBe("1 mile");
    expect(h.humanizeDistanceStringImperial(0.3)).toBe("1 foot");
    expect(h.humanizeDistanceStringImperial(1609.3, true)).toBe("1 mi");
    expect(h.humanizeDistanceStringImperial(0.3, true)).toBe("1 ft");
  });
});
