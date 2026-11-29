export type Basemap = "satellite" | "topography"
export type MapLayout = Basemap

export function normalizeMapLayout(value: unknown): MapLayout {
  return normalizeBasemap(value)
}

export function normalizeBasemap(value: unknown): Basemap {
  return value === "topography" ? "topography" : "satellite"
}

export const basemaps = {
  satellite: {
    tiles:
      "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution:
      'ภาพดาวเทียม © <a href="https://www.esri.com" target="_blank" rel="noopener noreferrer">Esri</a>, Maxar, Earthstar Geographics และ GIS User Community',
  },
  topography: {
    tiles:
      "https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
    attribution:
      'แผนที่ภูมิประเทศ © <a href="https://www.esri.com" target="_blank" rel="noopener noreferrer">Esri</a>, USGS และ GIS User Community',
  },
}

export function getBasemap(value: unknown) {
  return basemaps[normalizeBasemap(value)]
}
