import RouteInfoCard from "./RouteInfoCard"
import { routeInfo, routeInfoText } from "../customize/08-routes/route-info"
import HomePage from "./HomePage"
import { RichText } from "./RichText"
import { questOf, quests } from "./quests"
import { homeText } from "../customize/03-intro/text"
import { summaryStyle } from "../customize/09-summary/style"
import {
  Fragment,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import { createRoot } from "react-dom/client"
import L from "leaflet"
import {
  Navigation,
} from "lucide-react"
import { headerIcons } from "../customize/02-header/icons"
import { headerLogos } from "../customize/02-header/images"
import { headerText } from "../customize/02-header/text"
import { sidebarIcons } from "../customize/04-sidebar/icons"
import { sidebarText } from "../customize/04-sidebar/text"
import { mapIcons } from "../customize/05-map/icons"
import { mapImages } from "../customize/05-map/images"
import { mapText } from "../customize/05-map/text"
import { modalIcons } from "../customize/07-modal/icons"
import { storyImages } from "../customize/07-modal/images"
import { modalText } from "../customize/07-modal/text"
import MapCompass from "./MapCompass"
import SummaryMap from "./SummaryMap"
import SummaryPanel, { SummaryLegend } from "./SummaryPanel"
import { summaryEdges } from "./summaryEdges"
import { travelModeLabel, type JourneyFrame } from "./journey"
import { createLegJourney, legOrder, simulatableLegs } from "./legJourney"
import { stopPauseSeconds, travelModeColors } from "../customize/08-routes/routes"
import JourneyCanvas from "./JourneyCanvas"
import MapPopupContent, { type PopupAction } from "./MapPopupContent"
import { visibleMapCenterY } from "./phoneSheet"
import { sensoryItems } from "./sensory"
import {
  emptySensoryFilter,
  sensoryCount,
  isSensoryFilterActive,
  matchesSensoryFilter,
  toggleValue,
  type SensoryFilter,
} from "./sensoryFilter"
import { historicalMaps } from "./historicalMaps"
import { mondopCoordinates } from "./mondop"
import {
  getBasemap,
  normalizeBasemap,
  normalizeMapLayout,
  type Basemap,
  type MapLayout,
} from "./basemaps"
import {
  isPhraPhutthabat,
  legLabel,
  pilgrimageMapEras,
  pilgrimageMaps,
  defaultRouteId,
  scenicMaps,
  type Place,
  type PilgrimageMap,
  type RouteLeg,
  type TravelMode,
} from "./pilgrimageMaps"
import {
  mentionedSvg,
  mondopSvg,
  pinKind,
  pinSize,
  scenicLegendColor,
  placeIconHtml,
  stackOffsets,
  starSvgPath,
} from "./mapIcons"
export type { Place } from "./pilgrimageMaps"

// เส้นทางอื่นที่ติ๊กให้แสดงพร้อมกัน (นอกเหนือจากเส้นทางที่กำลังดูรายละเอียด)
import { viewBoundsPoints, type RouteOverlay } from "./viewBounds"
export type { RouteOverlay } from "./viewBounds"
export type LegVisibility = Record<RouteLeg, boolean>
const placeLeg = (place: Place): RouteLeg => place.leg ?? "outbound"
// ชื่อพาหนะแบบสั้น (จากข้อความใน 08-routes/routes.ts)
const modeName = (mode: TravelMode) =>
  travelModeLabel[mode].text.replace(/^เดินทาง(ทางบก)?ด้วย/, "")

const TerrainMap = lazy(() => import("./TerrainMap"))

// ชื่อบทและไอคอน กำหนดใน src/customize/04-sidebar/
const chapters = sidebarText.chapters.map((name, index) => ({
  name,
  icon: sidebarIcons.chapters[index],
}))
export type MapStatus = "loading" | "ready" | "error"
export type MapCamera = {
  latitude: number
  longitude: number
  zoom: number
}
export type MapActions = {
  zoomIn: () => void
  zoomOut: () => void
  reset: () => void
  focus: (index: number) => void
  focusCoordinate: (position: [number, number], zoom: number) => void
  route: () => void
  follow: (position: [number, number]) => void
  rotate: (degrees: number) => void
  north: () => void
}

function GeographicMap({
  historicalOpacity,
  visibleHistoricalMaps,
  routeMap,
  passingStop,
  selected,
  onSelect,
  playing,
  showPlaces,
  visiblePlaceIndexes,
  overlays,
  legs,
  onSelectOverlay,
  showRoutes,
  attempt,
  actions,
  onStatus,
  camera,
  journeyFrame,
  popupIndex,
  onPopupClose,
  onOpenPhraPhutthabat,
  popupActions,
  externalPopup = false,
  basemap = "satellite",
}: {
  historicalOpacity: number
  visibleHistoricalMaps: string[]
  routeMap: PilgrimageMap
  passingStop: number | null
  selected: number | null
  onSelect: (index: number) => void
  playing: boolean
  showPlaces: boolean
  visiblePlaceIndexes: number[]
  overlays: RouteOverlay[]
  legs: LegVisibility
  onSelectOverlay: (routeId: string, index: number) => void
  showRoutes: boolean
  attempt: number
  actions: React.RefObject<MapActions | null>
  onStatus: (status: MapStatus) => void
  camera: React.RefObject<MapCamera | null>
  journeyFrame: JourneyFrame | null
  popupIndex: number | null
  onPopupClose: () => void
  onOpenPhraPhutthabat?: () => void
  popupActions?: PopupAction[]
  externalPopup?: boolean
  basemap: Basemap
}) {
  const { places } = routeMap
  const overlaysRef = useRef(overlays)
  overlaysRef.current = overlays
  // ช่วงสุดท้ายที่เข้าสู่พระพุทธบาท
  const finalApproach = routeMap.journey[routeMap.journey.length - 1]?.path ?? []
  const element = useRef<HTMLDivElement>(null)
  const instance = useRef<L.Map | null>(null)
  useEffect(() => {
    if (!element.current) return
    const map = L.map(element.current, {
      preferCanvas: true,
      renderer: new JourneyCanvas(),
      zoomControl: false,
      attributionControl: true,
      minZoom: 5,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      maxZoom: 18,
    })
    instance.current = map
    map.attributionControl.setPrefix(
      '<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>',
    )
    L.control
      .scale({ position: "bottomleft", imperial: false, maxWidth: 80 })
      .addTo(map)
    const reset = () =>
      map.fitBounds(L.latLngBounds(viewBoundsPoints(routeMap, overlaysRef.current)), {
        paddingTopLeft: [35, 70],
        paddingBottomRight: [65, 45],
        maxZoom: routeMap.center ? 17 : 10,
        animate: false,
      })
    map.setView([14.3, 100.6], 9)
    reset()
    if (camera.current)
      map.setView(
        [camera.current.latitude, camera.current.longitude],
        camera.current.zoom,
      )
    const rememberCamera = () => {
      const center = map.getCenter()
      camera.current = {
        latitude: center.lat,
        longitude: center.lng,
        zoom: map.getZoom(),
      }
    }
    map.on("moveend", rememberCamera)
    actions.current = {
      zoomIn: () => map.zoomIn(),
      zoomOut: () => map.zoomOut(),
      reset,
      follow: (position) =>
        map.setView(position, Math.max(map.getZoom(), 11), { animate: false }),
      rotate: () => {},
      north: () => {},
      route: () => {
        if (finalApproach.length > 1)
          map.fitBounds(L.latLngBounds(finalApproach), {
            padding: [65, 65],
            maxZoom: 13,
          })
      },
      focusCoordinate: (position, zoom) =>
        map.setView(position, zoom, { animate: false }),
      focus: (index) => {
        map.setView(
          places[index].coordinates,
          isPhraPhutthabat(places[index]) ? 16 : routeMap.center ? 17 : 14,
          {
            animate: false,
          },
        )
        const size = map.getSize()
        const target = L.point(size.x / 2, size.y / 2)
        map.panBy(
          map
            .latLngToContainerPoint(places[index].coordinates)
            .subtract(target),
          {
            animate: !window.matchMedia("(prefers-reduced-motion: reduce)")
              .matches,
          },
        )
      },
    }
    let previousWidth = element.current.clientWidth
    let previousHeight = element.current.clientHeight
    const resize = new ResizeObserver(() => {
      map.invalidateSize({ pan: false })
      const width = element.current?.clientWidth ?? previousWidth
      const height = element.current?.clientHeight ?? previousHeight
      if (
        map.getZoom() <= 10 &&
        (Math.abs(width - previousWidth) > 150 ||
          Math.abs(height - previousHeight) > 100)
      )
        reset()
      previousWidth = width
      previousHeight = height
    })
    resize.observe(element.current)
    return () => {
      rememberCamera()
      map.off("moveend", rememberCamera)
      resize.disconnect()
      map.stop()
      map.eachLayer((layer) => {
        if (!(layer instanceof L.Renderer)) map.removeLayer(layer)
      })
      map.remove()
      instance.current = null
      actions.current = null
    }
  }, [])
  useEffect(() => {
    const map = instance.current
    if (!map) return
    onStatus("loading")
    let active = true
    let loaded = false
    const timeout = window.setTimeout(() => {
      if (active && !loaded) onStatus("error")
    }, 12000)
    const source = getBasemap(basemap)
    const imagery = L.tileLayer(source.tiles, {
      maxZoom: 18,
      attribution: source.attribution,
    })
    imagery.on("tileload", () => {
      if (active) {
        loaded = true
        window.clearTimeout(timeout)
        onStatus("ready")
      }
    })
    imagery.on("tileerror", () => {
      if (active && !loaded) onStatus("error")
    })
    imagery.addTo(map)
    return () => {
      active = false
      window.clearTimeout(timeout)
      if (instance.current === map) map.removeLayer(imagery)
    }
  }, [attempt, onStatus, basemap])
  useEffect(() => {
    const map = instance.current
    if (!map) return
    const group = L.layerGroup().addTo(map)
    const animatedRoutes: L.Polyline[] = []
    // ขากลับวาดเยื้องไปด้านข้าง (หน่วยพิกเซล) เพื่อไม่ทับขาไป คำนวณใหม่ทุกครั้งที่ซูม
    const offsetPath = (path: L.LatLngTuple[], pixels: number) => {
      const points = path.map((point) => map.latLngToLayerPoint(point))
      return points.map((point, index) => {
        const previous = points[Math.max(0, index - 1)]
        const next = points[Math.min(points.length - 1, index + 1)]
        const dx = next.x - previous.x
        const dy = next.y - previous.y
        const length = Math.hypot(dx, dy) || 1
        return map.layerPointToLatLng(
          L.point(
            point.x - (dy / length) * pixels,
            point.y + (dx / length) * pixels,
          ),
        )
      })
    }
    const returnLines: { lines: L.Polyline[]; path: L.LatLngTuple[] }[] = []
    const drawRoute = (route: PilgrimageMap, active: boolean) => {
      const weight = active ? 3.5 : 2.5
      const casing = (path: L.LatLngTuple[] | L.LatLng[], opacity: number) =>
        L.polyline(path, {
          color: "#0d1f17",
          weight: weight + 4,
          opacity,
          interactive: false,
        }).addTo(group)
      route.segments.forEach((segment) => {
        if (!legs[segment.leg] || segment.path.length < 2) return
        if (segment.leg === "return" || segment.leg === "secondReturn") {
          // ขากลับวาดเยื้องด้านข้าง: ขากลับหลัก = เส้นจุด, ขากลับเส้นทางที่สอง = เส้นประสั้นสลับจุด
          const shifted = offsetPath(segment.path, 7)
          const returnCasing = casing(shifted, active ? 0.4 : 0.3)
          const returnLine = L.polyline(shifted, {
            color: segment.color ?? route.color,
            weight: weight + 0.5,
            dashArray: segment.leg === "return" ? "1 8" : "7 6 1 6",
            lineCap: "round",
            interactive: Boolean(segment.label),
          }).addTo(group)
          if (segment.label)
            returnLine.bindTooltip(
              `${segment.label}${segment.approximate ? ` · ${mapText.approximate}` : ""}`,
              { sticky: true },
            )
          returnLines.push({
            lines: [returnCasing, returnLine],
            path: segment.path,
          })
          return
        }
        casing(segment.path, active ? 0.5 : 0.35)
        const line = L.polyline(segment.path, {
          color: segment.color ?? route.color,
          weight,
          dashArray: segment.leg === "second" ? "14 6 2 6" : undefined,
          interactive: Boolean(segment.label),
          className:
            active && playing && segment.leg === "outbound"
              ? "route-animation"
              : "",
        }).addTo(group)
        if (segment.label)
          line.bindTooltip(
            `${segment.label}${segment.approximate ? ` · ${mapText.approximate}` : ""}`,
            { sticky: true },
          )
        if (active && segment.leg === "outbound") animatedRoutes.push(line)
      })
    }
    const updateReturnLines = () =>
      returnLines.forEach(({ lines, path }) => {
        const shifted = offsetPath(path, 7)
        lines.forEach((line) => line.setLatLngs(shifted))
      })
    map.on("zoomend", updateReturnLines)
    if (showRoutes) {
      overlays.forEach(({ route }) => drawRoute(route, false))
      drawRoute(routeMap, true)
    }
    const addMarker = (
      place: Place,
      onClick: () => void,
      options: {
        color: string
        selected: boolean
        label?: string
        labelClass?: string
        zIndex: number
        offset?: [number, number]
      },
    ) => {
      const [width, height] = pinSize[pinKind(place)]
      const [dx, dy] = options.offset ?? [0, 0]
      const marker = L.marker(place.coordinates, {
        icon: L.divIcon({
          className: "story-map-marker",
          iconSize: [width, height],
          iconAnchor: [width / 2 - dx, height / 2 - dy],
          html: placeIconHtml(place, options),
        }),
        title: place.name,
        keyboard: true,
        riseOnHover: true,
        zIndexOffset: options.zIndex,
      }).addTo(group)
      marker.on("click", onClick)
      const markerElement = marker.getElement()
      markerElement?.setAttribute("aria-label", `${mapText.explorePlace}${place.name}`)
      markerElement?.setAttribute("aria-pressed", String(options.selected))
      markerElement?.addEventListener("keydown", (event) => {
        if (event.key === " ") {
          event.preventDefault()
          onClick()
        }
      })
    }
    const visiblePlaces = new Set(visiblePlaceIndexes)
    const offsets = stackOffsets([
      ...overlays.flatMap(({ route, visible }) =>
        visible.map((index) => ({
          key: `${route.id}:${index}`,
          place: route.places[index],
        })),
      ),
      ...visiblePlaceIndexes.map((index) => ({
        key: `${routeMap.id}:${index}`,
        place: places[index],
      })),
    ])
    if (showPlaces) {
      overlays.forEach(({ route, visible }) =>
        visible.forEach((index) =>
          addMarker(route.places[index], () => onSelectOverlay(route.id, index), {
            color: route.color,
            selected: false,
            zIndex: pinKind(route.places[index]) === "mondop" ? 300 : 0,
            offset: offsets.get(`${route.id}:${index}`),
          }),
        ),
      )
      places.forEach((place, index) => {
        if (!visiblePlaces.has(index)) return
        const isSelected = selected === index
        const kind = pinKind(place)
        addMarker(place, () => onSelect(index), {
          color: routeMap.color,
          selected: isSelected,
          label: place.name,
          labelClass:
            passingStop === index
              ? "simulation-stop-label"
              : place.showLabel === false
                ? "is-label-suppressed"
                : "",
          // จุดที่มีคำอธิบายอยู่บนสุด (เช่น สระยอ 2 จุดที่พิกัดเดียวกัน)
          zIndex:
            (isSelected ? 1000 : kind === "mondop" ? 600 : kind === "star" ? 400 : 200) +
            (place.text ? 100 : 0),
          offset: offsets.get(`${routeMap.id}:${index}`),
        })
      })
    }
    const pulse =
      playing && selected !== null
        ? L.circleMarker(places[selected].coordinates, {
            radius: 21,
            color: routeMap.color,
            weight: 1,
            fillOpacity: 0.15,
            interactive: false,
            className: "marker-pulse",
          }).addTo(group)
        : null
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const started = performance.now()
    const animation = playing
      ? window.setInterval(() => {
          if (reducedMotion.matches) return
          const elapsed = performance.now() - started
          const phase = ((elapsed / 1000) * 36) % 36
          const dashArray =
            phase <= 28
              ? `0 ${phase} 8 ${28 - phase}`
              : `${phase - 28} 28 ${36 - phase} 0`
          animatedRoutes.forEach((route) => route.setStyle({ dashArray }))
          pulse?.setStyle({
            opacity: 0.45 - Math.cos((elapsed / 1500) * Math.PI) * 0.2,
          })
        }, 80)
      : null
    return () => {
      if (animation !== null) window.clearInterval(animation)
      map.off("zoomend", updateReturnLines)
      if (instance.current === map) map.removeLayer(group)
    }
  }, [
    selected,
    onSelect,
    onSelectOverlay,
    playing,
    showPlaces,
    showRoutes,
    basemap,
    passingStop,
    visiblePlaceIndexes,
    overlays,
    legs,
  ])
  useEffect(() => {
    const map = instance.current
    if (!map || visibleHistoricalMaps.length === 0) return
    const overlays = historicalMaps
      .filter((historicalMap) =>
        visibleHistoricalMaps.includes(historicalMap.id),
      )
      .map((historicalMap) =>
        L.imageOverlay(historicalMap.image, historicalMap.bounds, {
          opacity: historicalOpacity,
          interactive: false,
          className: "historical-map-overlay",
        }).addTo(map),
      )
    return () => {
      if (instance.current === map)
        overlays.forEach((overlay) => map.removeLayer(overlay))
    }
  }, [historicalOpacity, visibleHistoricalMaps])
  const traveler = useRef<L.Marker | null>(null)
  const traveledRoute = useRef<L.Polyline | null>(null)
  useEffect(() => {
    const map = instance.current
    if (!map || !journeyFrame) return
    const marker = L.marker(journeyFrame.position, {
      icon: L.divIcon({
        className: "simulation-sticker",
        html: travelModeLabel[journeyFrame.mode].icon,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      }),
      interactive: false,
      zIndexOffset: 1000,
    }).addTo(map)
    const trail = L.polyline(journeyFrame.trail, {
      color: "#d5ac57",
      weight: 5,
      opacity: 0.9,
      interactive: false,
    }).addTo(map)
    traveler.current = marker
    traveledRoute.current = trail
    return () => {
      if (instance.current === map) {
        map.removeLayer(marker)
        map.removeLayer(trail)
      }
      traveler.current = null
      traveledRoute.current = null
    }
  }, [journeyFrame !== null])
  useEffect(() => {
    if (!journeyFrame) ret
