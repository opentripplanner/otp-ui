import { Polygon } from "geojson";
import React from "react";
import { Layer, Source } from "react-map-gl/maplibre";

interface FillOptions {
  fillColor?: string;
  fillOpacity?: number;
  fillOutlineColor?: string;
}

interface PolygonProps {
  feature: Polygon;
  fillOptions?: FillOptions;
  name: string;
}

const PolygonLayer = ({
  feature,
  fillOptions = {
    fillColor: "gray",
    fillOpacity: 0.5,
    fillOutlineColor: "gray"
  },
  name
}: PolygonProps): JSX.Element => (
  <Source data={feature} id={name} key={name} type="geojson">
    <Layer
      id={name}
      paint={{
        "fill-color": fillOptions.fillColor,
        "fill-opacity": fillOptions.fillOpacity,
        "fill-outline-color": fillOptions.fillOutlineColor
      }}
      type="fill"
    />
  </Source>
);

export default PolygonLayer;
