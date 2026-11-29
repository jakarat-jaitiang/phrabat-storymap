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
import { visibleMapCenterY, legendClearance } from "./phoneSheet"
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
  const legsRef = useRef(legs)
  legsRef.current = legs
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
      map.fitBounds(L.latLngBounds(viewBoundsPoints(routeMap, overlaysRef.current, (leg) => legsRef.current[leg as RouteLeg])), {
        paddingTopLeft: [35, 70],
        paddingBottomRight: [65, legendClearance(map.getContainer(), 45)],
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
    if (!journeyFrame) return
    traveler.current?.setLatLng(journeyFrame.position)
    const sticker = traveler.current?.getElement()
    if (sticker) {
      sticker.textContent = travelModeLabel[journeyFrame.mode].icon
      sticker.setAttribute(
        "aria-label",
        travelModeLabel[journeyFrame.mode].text,
      )
    }
    traveledRoute.current?.setLatLngs(showRoutes ? journeyFrame.trail : [])
  }, [journeyFrame, showRoutes])
  useEffect(() => {
    const map = instance.current
    if (map && popupIndex !== null && showPlaces && externalPopup && places[popupIndex]) {
      // โทรศัพท์: เลื่อนแผนที่ให้สถานที่อยู่เหนือแผ่นข้อมูลด้านล่าง (รอให้แผนที่ปรับขนาดเสร็จก่อน)
      const target = places[popupIndex].coordinates
      const pan = () => {
        map.invalidateSize({ pan: false })
        const size = map.getSize()
        const point = map.latLngToContainerPoint(target)
        const targetY = visibleMapCenterY(map.getContainer())
        if (Math.abs(point.y - targetY) > 30 || point.x < 20 || point.x > size.x - 20)
          map.panBy([point.x - size.x / 2, point.y - targetY], { animate: true })
      }
      const timer = window.setTimeout(pan, 80)
      return () => window.clearTimeout(timer)
    }
    // โทรศัพท์: แสดงข้อมูลสถานที่เป็นแผ่นด้านล่างจอ (App) แทน popup บนแผนที่
    if (!map || popupIndex === null || !showPlaces || externalPopup) {
      return
    }
    const content = document.createElement("div")
    const popupRoot = createRoot(content)
    popupRoot.render(
      <MapPopupContent
        place={places[popupIndex]}
        onClose={onPopupClose}
        onOpenPhraPhutthabat={
          pinKind(places[popupIndex]) === "mondop" ? onOpenPhraPhutthabat : undefined
        }
        actions={popupActions}
      />,
    )
    content.style.width = `${Math.min(340, map.getSize().x - 64)}px`
    content.style.setProperty(
      "--popup-max-height",
      `${Math.max(80, map.getSize().y - 100)}px`,
    )
    const popup = L.popup({
      className: "story-place-popup",
      closeButton: false,
      offset: [0, -16],
      maxWidth: Math.min(350, map.getSize().x - 36),
      autoPanPaddingTopLeft: [12, 68],
      autoPanPaddingBottomRight: [12, 20],
    })
      .setLatLng(places[popupIndex].coordinates)
      .setContent(content)
      .openOn(map)
    const resize = () => {
      content.style.width = `${Math.min(340, map.getSize().x - 64)}px`
      popup.options.maxWidth = Math.min(350, map.getSize().x - 36)
      content.style.setProperty(
        "--popup-max-height",
        `${Math.max(80, map.getSize().y - 100)}px`,
      )
      popup.update()
      keepInView()
    }
    // เนื้อหา popup เรนเดอร์ทีหลัง: เมื่อขนาดเปลี่ยน เลื่อนแผนที่ให้หัว popup ไม่ถูกบัง
    const keepInView = () => {
      const element = popup.getElement()
      if (!element || element.offsetHeight < 20) return
      const top =
        element.getBoundingClientRect().top -
        map.getContainer().getBoundingClientRect().top
      if (top < 68) map.panBy([0, top - 68], { animate: false })
    }
    const contentSize = new ResizeObserver(() => {
      popup.update()
      keepInView()
    })
    contentSize.observe(content)
    popup.on("remove", onPopupClose)
    const frame = requestAnimationFrame(resize)
    map.on("resize", resize)
    return () => {
      cancelAnimationFrame(frame)
      contentSize.disconnect()
      map.off("resize", resize)
      popup.off("remove", onPopupClose)
      popup.remove()
      popupRoot.unmount()
    }
  }, [popupIndex, showPlaces, onPopupClose, onOpenPhraPhutthabat, popupActions, externalPopup, places])
  return (
    <div className="absolute inset-0 z-0">
      <div
        ref={element}
        className="h-full w-full"
        role="region"
        aria-label={
          basemap === "satellite"
            ? mapText.satelliteMapLabel
            : mapText.topographyMapLabel
        }
      />
    </div>
  )
}

export default function App() {
  const [activeMapId, setActiveMapId] = useState(defaultRouteId)
  const activeMap =
    pilgrimageMaps.find((item) => item.id === activeMapId) ?? pilgrimageMaps[0]
  // เส้นทางที่ติ๊กให้แสดงบนแผนที่ (เส้นทางที่กำลังดูรายละเอียดต้องอยู่ในนี้เสมอ)
  // โหมดเลือกอิสระ: ค่าเริ่มต้นแสดงทุกเส้นทาง แล้วผู้ใช้ติ๊กออกเองได้
  const allRouteIds = () =>
    pilgrimageMaps.filter((route) => route.available).map((route) => route.id)
  const allScenicIds = () => scenicMaps.map((route) => route.id)
  const [visibleRouteIds, setVisibleRouteIds] = useState<string[]>(allRouteIds)
  // รมณียสถานแยกตามวรรณกรรม (บทพระพุทธบาท)
  const [activeScenicId, setActiveScenicId] = useState(scenicMaps[0].id)
  const [visibleScenicIds, setVisibleScenicIds] = useState<string[]>(allScenicIds)
  const activeScenicMap =
    scenicMaps.find((item) => item.id === activeScenicId) ?? scenicMaps[0]
  // โหมดเลือกอิสระ: ค่าเริ่มต้นแสดงทุกช่วง (ขาไป ขากลับ ฯลฯ) ติ๊กออกเองได้
  const defaultLegs: LegVisibility = {
    outbound: true,
    return: true,
    second: true,
    secondReturn: true,
  }
  // เส้นทางที่เลือกจากหน้าหลัก: เริ่มที่ขาไปก่อน
  const questStartLegs: LegVisibility = {
    outbound: true,
    return: false,
    second: false,
    secondReturn: false,
  }
  const [legs, setLegs] = useState<LegVisibility>(defaultLegs)
  // หน้าแรก = บทนำ
  const [chapter, setChapter] = useState(0)
  // โทรศัพท์ (จอแคบ): ข้อมูลสถานที่แสดงเป็นแผ่นด้านล่างจอ
  const phoneQuery = "(max-width: 767px)"
  const [isPhone, setIsPhone] = useState(() => window.matchMedia(phoneQuery).matches)
  useEffect(() => {
    const media = window.matchMedia(phoneQuery)
    const update = () => setIsPhone(media.matches)
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  // ภารกิจ (เส้นทางที่เลือกจากหน้าหลัก): null = สำรวจแบบอิสระ
  const [questId, setQuestId] = useState<string | null>(null)
  const quest = questOf(questId)

  // บทพระพุทธบาท แสดงเฉพาะพระพุทธบาทและรมณียสถาน แยกจากเส้นทาง
  const isScenic = chapter === 1
  // บทสรุป: แผนที่แสดงเฉพาะช่วงย่อยของเส้นทาง (edge)
  const isSummary = chapter === 3
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const displayMap = isScenic ? activeScenicMap : activeMap
  // หน้าเส้นทางที่เลือกจากหน้าหลัก: สีเส้นตามพาหนะ
  const modeColored = questId !== null && chapter === 2
  const mapRouteMap = useMemo(
    () =>
      modeColored
        ? {
            ...displayMap,
            segments: displayMap.segments.map((segment) => ({
              ...segment,
              color: travelModeColors[segment.mode] ?? displayMap.color,
            })),
          }
        : displayMap,
    [modeColored, displayMap],
  )
  // ชุดเส้นทางของบทที่กำลังดู
  const areaMaps = isScenic ? scenicMaps : pilgrimageMaps
  const areaVisibleIds = isScenic ? visibleScenicIds : visibleRouteIds
  const setAreaVisibleIds = isScenic ? setVisibleScenicIds : setVisibleRouteIds
  const setAreaActiveId = isScenic ? setActiveScenicId : setActiveMapId
  const { places } = displayMap
  // ข้อมูลวรรณกรรมของเรื่องที่กำลังดู (บทพระพุทธบาทใช้รหัสเรื่องเดียวกับเส้นทาง)
  const infoRoute = isScenic
    ? (pilgrimageMaps.find((route) => `${route.id}--scenic` === activeScenicMap.id) ??
      activeScenicMap)
    : activeMap
  const routeInfoEntry = isSummary ? undefined : routeInfo[infoRoute.id]
  const [placeSearch, setPlaceSearch] = useState("")
  const [sensoryFilter, setSensoryFilter] =
    useState<SensoryFilter>(emptySensoryFilter)
  const sensoryFilterActive = isSensoryFilterActive(sensoryFilter)
  // เล่มวรรณกรรมที่ซ่อน (ข้อมูลอยุธยา)
  const [hiddenBooks, setHiddenBooks] = useState<string[]>([])
  const bookIsVisible = useCallback(
    (item: Place) => !(item.book && hiddenBooks.includes(item.book)),
    [hiddenBooks],
  )
  const placeIsVisible = useCallback(
    (item: Place) =>
      matchesSensoryFilter(item, sensoryFilter) &&
      bookIsVisible(item) &&
      (isScenic || legs[placeLeg(item)]),
    [sensoryFilter, legs, isScenic, bookIsVisible],
  )
  // หมุดของเส้นทางการเดินทาง (ใช้กรองช่วงเสมอ แม้อยู่ในบทพระพุทธบาท)
  const routePlaceIsVisible = useCallback(
    (item: Place) =>
      matchesSensoryFilter(item, sensoryFilter) &&
      bookIsVisible(item) &&
      legs[placeLeg(item)],
    [sensoryFilter, legs, bookIsVisible],
  )
  const visibleStopsRef = useRef<Set<number>>(new Set())
  const visiblePlaceIndexes = useMemo(
    () =>
      places.flatMap((item, index) => (placeIsVisible(item) ? [index] : [])),
    [places, placeIsVisible],
  )
  const overlays = useMemo<RouteOverlay[]>(
    () => [
      // บทพระพุทธบาท: แสดงเฉพาะพระพุทธบาท + รมณียสถานของวรรณกรรมอื่นที่ติ๊กไว้
      ...areaMaps
        .filter(
          (route) =>
            route.id !== displayMap.id && areaVisibleIds.includes(route.id),
        )
        .map((route) => ({
          route,
          visible: route.places.flatMap((item, index) =>
            placeIsVisible(item) ? [index] : [],
          ),
        })),
    ],
    [
      areaMaps,
      displayMap,
      areaVisibleIds,
      placeIsVisible,
      isScenic,
      visibleRouteIds,
      routePlaceIsVisible,
    ],
  )
  const searchTerm = placeSearch.trim()
  const listedPlaces = visiblePlaceIndexes
    .map((index) => ({ item: places[index], index }))
    .filter(
      ({ item }) =>
        item.name.includes(searchTerm) || item.commonName.includes(searchTerm),
    )
  // จำนวนสถานที่ในเส้นทางนี้ที่ตรงกับแต่ละตัวเลือก (ไม่ขึ้นกับตัวกรองอื่น)
  // ช่วงจำนวนประสาทสัมผัส (แถบเลื่อน 0–5): ไม่ได้กรอง = ทั้งช่วง
  const countMin = sensoryFilter.counts.length ? Math.min(...sensoryFilter.counts) : 0
  const countMax = sensoryFilter.counts.length ? Math.max(...sensoryFilter.counts) : 5
  const setCountRange = (min: number, max: number) =>
    setSensoryFilter((current) => ({
      ...current,
      counts:
        min <= 0 && max >= 5
          ? []
          : Array.from({ length: max - min + 1 }, (_, offset) => min + offset),
    }))
  const countRangeTotal = places.filter((item) => {
    if (!legs[placeLeg(item)]) return false
    const count = sensoryCount(item)
    return count >= countMin && count <= countMax
  }).length
  const sensoryTypeTotals = sensoryItems.map(
    ({ type }) => places.filter((item) => item.sensory.includes(type)).length,
  )
  // การจำลองการเดินทางใช้ขาไปของเส้นทางที่กำลังดู (จุดขากลับไม่นับเป็นจุดแวะ)
  // ช่วงการเดินทางที่จำลอง (หน้าเส้นทางที่เลือกจากหน้าหลักเลือกได้ทุกช่วงที่มีเส้น)
  const [simLeg, setSimLeg] = useState<RouteLeg>("outbound")
  const simLegRef = useRef<RouteLeg>("outbound")
  simLegRef.current = simLeg
  const journey = useMemo(
    () => createLegJourney(activeMap, simLeg),
    [activeMap, simLeg],
  )
  const [selected, setSelected] = useState<number | null>(null)
  visibleStopsRef.current = new Set(visiblePlaceIndexes)
  const [playing, setPlaying] = useState(false)
  const [simulation, setSimulation] = useState(false)
  const [progress, setProgress] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [followJourney, setFollowJourney] = useState(true)
  const [popupIndex, setPopupIndex] = useState<number | null>(null)
  const progressRef = useRef(0)
  const dwellUntilRef = useRef(0)
  const journeyFrame = useMemo(
    () => (simulation ? journey.frame(progress) : null),
    [simulation, progress, journey],
  )
  const [passingStop, setPassingStop] = useState<number | null>(null)
  const currentStop = journeyFrame?.stop ?? null
  useEffect(() => {
    setPassingStop(currentStop)
    if (currentStop === null) return
    const timeout = window.setTimeout(() => setPassingStop(null), 4000)
    return () => window.clearTimeout(timeout)
  }, [currentStop, activeMapId])
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d")
  // มุมกล้อง 3D (องศาจากทิศเหนือ) สำหรับเข็มทิศ
  const [bearing, setBearing] = useState(0)
  const [pendingOverlay, setPendingOverlay] = useState<{
    routeId: string
    index: number
  } | null>(null)
  const [basemapSelection, setBasemap] = useState<MapLayout>("satellite")
  const mapLayout = normalizeMapLayout(basemapSelection)
  const basemap = normalizeBasemap(mapLayout)
  const [storyExpanded, setStoryExpanded] = useState(false)
  // คำอธิบายสัญลักษณ์บนจอเล็ก (มือถือ/จอเตี้ย) พับเก็บเป็นปุ่ม
  const [legendOpen, setLegendOpen] = useState(false)
  // ข้อมูลวรรณกรรม (ปุ่มมุมซ้ายล่างของแผนที่)
  const [infoOpen, setInfoOpen] = useState(false)
  // เปิดข้อมูลสถานที่ → ปิดข้อมูลวรรณกรรม ไม่ให้บังกัน
  useEffect(() => {
    if (popupIndex !== null) setInfoOpen(false)
  }, [popupIndex])
  // มุมกล้องแยกตามพื้นที่: เส้นทาง และ พระพุทธบาท/รมณียสถาน
  const routeCamera = useRef<MapCamera | null>(null)
  const scenicCamera = useRef<MapCamera | null>(null)
  const camera = isScenic ? scenicCamera : routeCamera
  const [mapStatus, setMapStatus] = useState<MapStatus>("loading")
  const [mapAttempt, setMapAttempt] = useState(0)
  const [showPlaces, setShowPlaces] = useState(true)
  const [showRoutes, setShowRoutes] = useState(true)
  const [showMondop, setShowMondop] = useState(true)
  const [visibleHistoricalMaps, setVisibleHistoricalMaps] = useState<string[]>(
    [],
  )
  const [historicalOpacity, setHistoricalOpacity] = useState(0.6)
  const [layersOpen, setLayersOpen] = useState(false)
  const [modal, setModal] = useState<"about" | "story" | "share" | null>(null)
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)
  const appRef = useRef<HTMLDivElement>(null)
  const mapActions = useRef<MapActions | null>(null)
  const dialogRef = useRef<HTMLElement>(null)
  const layersRef = useRef<HTMLDivElement>(null)
  const place = selected !== null ? places[selected] : null
  const mondopPlaceIndex = places.findIndex(
    (item) => item.literaryName === "มณฑปพระพุทธบาท" || isPhraPhutthabat(item),
  )
  const selectPlace = useCallback(
    (index: number) => {
      setSelected(index)
      setPlaying(false)
      const stopProgress = isScenic ? undefined : journey.pauseProgress[index]
      if (stopProgress !== undefined && Number.isFinite(stopProgress)) {
        progressRef.current = stopProgress
        setProgress(progressRef.current)
      }
      mapActions.current?.focus(index)
      setPopupIndex(index)
      // มือถือแนวตั้ง: พับแผงลงเพื่อให้เห็นแผนที่และข้อมูลสถานที่เต็มที่
      if (window.matchMedia("(max-width: 767px) and (min-height: 501px)").matches)
        setStoryExpanded(false)
    },
    [journey, isScenic],
  )
  const resetJourney = () => {
    setPlaying(false)
    setSimulation(false)
    setSelected(null)
    setPopupIndex(null)
    progressRef.current = 0
    setProgress(0)
  }
  // เปลี่ยนเส้นทางที่กำลังดูรายละเอียด (คงมุมกล้องเดิมไว้)
  const focusRoute = (routeId: string) => {
    if (routeId === displayMap.id) return
    resetJourney()
    setPlaceSearch("")
    setAreaVisibleIds((current) =>
      current.includes(routeId) ? current : [...current, routeId],
    )
    if (viewMode === "3d") setMapStatus("loading")
    setAreaActiveId(routeId)
  }
  const toggleRouteVisible = (routeId: string) => {
    const isVisible = areaVisibleIds.includes(routeId)
    if (isVisible && areaVisibleIds.length === 1) return
    const next = isVisible
      ? areaVisibleIds.filter((id) => id !== routeId)
      : [...areaVisibleIds, routeId]
    setAreaVisibleIds(next)
    if (isVisible && routeId === displayMap.id) focusRoute(next[0])
  }
  // คลิกหมุดของเส้นทางอื่น: สลับไปดูเส้นทางนั้น แล้วเปิดสถานที่ที่คลิก
  const selectOverlayPlace = useCallback((routeId: string, index: number) => {
    setPendingOverlay({ routeId, index })
  }, [])
  useEffect(() => {
    if (!pendingOverlay) return
    // คลิกหมุดเส้นทางการเดินทางขณะอยู่ในบทพระพุทธบาท: ไปบทการเดินทางก่อน
    if (
      isScenic &&
      pilgrimageMaps.some((route) => route.id === pendingOverlay.routeId)
    ) {
      chooseChapter(2)
      return
    }
    if (pendingOverlay.routeId !== displayMap.id) {
      focusRoute(pendingOverlay.routeId)
      return
    }
    selectPlace(pendingOverlay.index)
    setPendingOverlay(null)
  }, [pendingOverlay, displayMap.id, isScenic])
  const closePopup = useCallback(() => setPopupIndex(null), [])
  // ปุ่มในป๊อปอัปวัดพระพุทธบาท: ไปบทพระพุทธบาท (เลือกรมณียสถานของวรรณกรรมเดียวกันถ้ามี)
  const chooseChapterRef = useRef<(index: number) => void>(() => {})
  const questIdRef = useRef<string | null>(null)
  questIdRef.current = questId
  const templeIndexRef = useRef<number | null>(null)
  const openPhraPhutthabat = useCallback(() => {
    const scenicId = `${displayMap.id}--scenic`
    if (scenicMaps.some((route) => route.id === scenicId)) {
      setVisibleScenicIds((current) =>
        questIdRef.current
          ? [scenicId]
          : current.includes(scenicId)
            ? current
            : [...current, scenicId],
      )
      setActiveScenicId(scenicId)
    }
    chooseChapterRef.current(1)
  }, [displayMap.id])
  // เมื่อเปลี่ยนตัวกรอง ปิดสถานที่ที่ถูกซ่อนไป
  useEffect(() => {
    setPopupIndex((current) =>
      current !== null && !visiblePlaceIndexes.includes(current)
        ? null
        : current,
    )
    if (!playing)
      setSelected((current) =>
        current !== null && !visiblePlaceIndexes.includes(current)
          ? null
          : current,
      )
  }, [visiblePlaceIndexes])
  const stepPlace = (direction: 1 | -1) => {
    if (visiblePlaceIndexes.length === 0) return
    const position = selected === null ? -1 : visiblePlaceIndexes.indexOf(selected)
    const next =
      position === -1
        ? direction === 1
          ? 0
          : visiblePlaceIndexes.length - 1
        : (position + direction + visiblePlaceIndexes.length) %
          visiblePlaceIndexes.length
    selectPlace(visiblePlaceIndexes[next])
  }
  const exploreFreely = useCallback(() => setFollowJourney(false), [])
  useEffect(() => {
    document.documentElement.lang = "th"
    document.title = headerText.pageTitle
  }, [])
  useEffect(() => {
    if (!playing) return
    let previousTime = performance.now()
    const interval = window.setInterval(() => {
      const now = performance.now()
      const elapsed = Math.min(now - previousTime, 250)
      previousTime = now
      // หยุดที่สถานที่ครู่หนึ่ง (แสดงชื่อ) แล้วเดินทางต่อเอง
      if (now < dwellUntilRef.current) return
      const target = Math.min(1, progressRef.current + (elapsed * speed) / 60000)
      // ผ่านสถานที่: หยุดแสดงชื่อ · วัดพระพุทธบาท (ปลายขาไป) เปิดข้อมูลให้เลือกว่าจะไปไหนต่อ
      let nextStop: number | null = null
      journey.pauseProgress.forEach((value, index) => {
        if (
          Number.isFinite(value) &&
          value > progressRef.current + 0.000001 &&
          value <= target &&
          visibleStopsRef.current.has(index) &&
          (nextStop === null || value < journey.pauseProgress[nextStop])
        )
          nextStop = index
      })
      if (nextStop !== null) {
        progressRef.current = journey.pauseProgress[nextStop]
        setProgress(progressRef.current)
        setSelected(nextStop)
        const atTemple =
          simLegRef.current === "outbound" && nextStop === templeIndexRef.current
        if (!atTemple) {
          // เร่งความเร็วการจำลองแล้ว หยุดสั้นลงตามสัดส่วน (0.6–3 วินาที)
          dwellUntilRef.current =
            now + Math.min(3, Math.max(0.6, stopPauseSeconds / speed)) * 1000
          return
        }
        setPlaying(false)
        setPopupIndex(nextStop)
        // มือถือแนวตั้ง: พับแผงลงให้เห็นแผนที่และข้อมูลสถานที่เต็มที่
        if (window.matchMedia("(max-width: 767px) and (min-height: 501px)").matches)
          setStoryExpanded(false)
        return
      }
      progressRef.current = target
      setProgress(progressRef.current)
      setSelected(journey.frame(progressRef.current).stop)
      if (progressRef.current >= 1) {
        setPlaying(false)
        // หน้าเส้นทางที่เลือก: จบขาไปแล้ว เปิดข้อมูลวัดพระพุทธบาทให้เลือกว่าจะไปไหนต่อ
        if (
          questIdRef.current &&
          simLegRef.current === "outbound" &&
          templeIndexRef.current !== null
        ) {
          setSelected(templeIndexRef.current)
          setPopupIndex(templeIndexRef.current)
        }
      }
    }, 80)
    return () => window.clearInterval(interval)
  }, [playing, speed, journey])
  useEffect(() => {
    if (simulation && followJourney && journeyFrame && mapStatus === "ready") {
      mapActions.current?.follow(journeyFrame.position)
    }
  }, [simulation, followJourney, journeyFrame, mapStatus])
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPopupIndex(null)
        setModal(null)
        setLayersOpen(false)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])
  useEffect(() => {
    if (!layersOpen) return
    const closeOutside = (event: PointerEvent) => {
      if (!layersRef.current?.contains(event.target as Node))
        setLayersOpen(false)
    }
    document.addEventListener("pointerdown", closeOutside)
    return () => document.removeEventListener("pointerdown", closeOutside)
  }, [layersOpen])
  useEffect(() => {
    if (!modal) return
    const previous = document.activeElement as HTMLElement | null
    const dialog = dialogRef.current
    dialog?.querySelector<HTMLElement>("button")?.focus()
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !dialog) return
      const controls = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button, input, a[href], [tabindex="0"]',
        ),
      )
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener("keydown", trap)
    return () => {
      document.removeEventListener("keydown", trap)
      previous?.focus()
    }
  }, [modal])
  // หน้าเส้นทางที่เลือก: เลื่อนรายชื่อให้เห็นสถานที่ปัจจุบัน
  useEffect(() => {
    if (questId === null || chapter !== 2 || selected === null) return
    document
      .querySelector(".quest-stop.is-current")
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [questId, chapter, selected])
  const chooseChapter = (index: number) => {
    if (index === 0) {
      // ออกจากเส้นทางที่เลือก: กลับมาแสดงทุกเส้นทาง/รมณียสถานสำหรับโหมดเลือกอิสระ
      if (questId !== null) {
        setVisibleRouteIds(allRouteIds())
        setVisibleScenicIds(allScenicIds())
        setActiveMapId(defaultRouteId)
        setActiveScenicId(scenicMaps[0].id)
        setLegs(defaultLegs)
        resetJourney()
      }
      setQuestId(null)
      setSimLeg("outbound")
    }
    // แผนที่บทสรุปเป็นคนละตัวกับแผนที่ปกติ: แสดงสถานะกำลังโหลดเมื่อสลับ
    if ((index === 3) !== isSummary) setMapStatus("loading")
    setSelectedEdgeId(null)
    setPopupIndex(null)
    setPlaying(false)
    setSimulation(false)
    setLayersOpen(false)
    setPlaceSearch("")
    const switchingArea = (index === 1) !== isScenic
    setChapter(index)
    if (index === 1) {
      // พระพุทธบาท: ซูมให้พระพุทธบาทเป็นศูนย์กลางพร้อมรมณียสถาน และเปิด 3D
      setSelected(0)
      scenicCamera.current = null
      if (viewMode !== "3d") {
        setMapStatus("loading")
        setViewMode("3d")
      } else if (!switchingArea) mapActions.current?.reset()
      else setMapStatus("loading")
    } else {
      setSelected(null)
      if (switchingArea) {
        if (viewMode === "3d") setMapStatus("loading")
      } else mapActions.current?.reset()
    }
  }
  chooseChapterRef.current = chooseChapter
  // เริ่มภารกิจ: ไปบทการเดินทาง แสดงเฉพาะเส้นทางนี้ (ขาไป)
  const startQuest = (routeId: string) => {
    chooseChapter(2)
    resetJourney()
    setLegs(questStartLegs)
    setVisibleRouteIds([routeId])
    setActiveMapId(routeId)
    setQuestId(routeId)
    setSimLeg("outbound")
    setStoryExpanded(false)
  }
  // ภารกิจ: ไปพระพุทธบาท แสดงเฉพาะรมณียสถานของเรื่องนี้
  const enterQuestScenic = () => {
    if (!quest?.scenicId) return
    setVisibleScenicIds([quest.scenicId])
    setActiveScenicId(quest.scenicId)
    chooseChapter(1)
  }
  const backToQuestRoute = () => {
    if (!quest) return
    chooseChapter(2)
    setVisibleRouteIds([quest.route.id])
    setActiveMapId(quest.route.id)
    setLegs({ outbound: false, return: false, second: false, secondReturn: false, [simLeg]: true })
  }
  // เลือกช่วงการเดินทางที่จะดู/จำลอง (หน้าเส้นทางที่เลือก) · play = เริ่มจำลองทันที
  const chooseLeg = (leg: RouteLeg, play = false) => {
    resetJourney()
    setSimLeg(leg)
    setLegs({ outbound: false, return: false, second: false, secondReturn: false, [leg]: true })
    setPlaceSearch("")
    if (play) setAutoStart(true)
    // รอให้แผนที่รับช่วงที่เลือกก่อน แล้วค่อยปรับกรอบ (รวมจุดที่กล่าวถึงของช่วงนั้น)
    else window.setTimeout(() => mapActions.current?.reset(), 0)
  }
  // วัดพระพุทธบาท (จุดหมายของขาไป) ในเส้นทางนี้
  const templeIndex = useMemo(() => {
    const index = activeMap.places.findIndex(
      (item) => pinKind(item) === "mondop" && placeLeg(item) === "outbound",
    )
    return index >= 0 ? index : null
  }, [activeMap])
  templeIndexRef.current = templeIndex
  // ช่วงการเดินทางที่จำลองได้ของเส้นทางนี้
  const questLegs = quest ? simulatableLegs(activeMap) : []
  // จุดแวะสุดท้ายของช่วงที่จำลอง (เฉพาะจุดที่แสดงอยู่)
  const lastStop = useMemo(() => {
    let last: number | null = null
    journey.pauseProgress.forEach((value, index) => {
      if (
        Number.isFinite(value) &&
        value <= 1 &&
        visiblePlaceIndexes.includes(index) &&
        (last === null || value >= journey.pauseProgress[last])
      )
        last = index
    })
    return last
  }, [journey, visiblePlaceIndexes])
  // หยุดอยู่ที่สถานที่ระหว่างจำลอง (popup ของจุดนี้เปิดอยู่)
  const pausedHere =
    simulation &&
    !playing &&
    popupIndex !== null &&
    Number.isFinite(journey.pauseProgress[popupIndex]) &&
    Math.abs(journey.pauseProgress[popupIndex] - progress) < 0.000001
  const popupHandlers = useRef({
    resume: () => {},
    scenic: () => {},
    leg: (_leg: RouteLeg) => {},
    home: () => {},
  })
  popupHandlers.current = {
    resume: () => {
      setPopupIndex(null)
      setPlaying(true)
    },
    scenic: enterQuestScenic,
    leg: (leg: RouteLeg) => chooseLeg(leg, true),
    home: () => chooseChapter(0),
  }
  // ช่วงการเดินทางอื่นของเรื่องนี้ (ปุ่ม "ดูเส้นทางย่อย")
  const otherLegs = questLegs.filter((leg) => leg !== simLeg)
  // ปุ่มท้าย popup: เดินทางต่อ / สำรวจรมณียสถาน / เส้นทางย่อยอื่น / กลับหน้าหลัก
  const popupActions = useMemo(() => {
    if (popupIndex === null || isScenic || !places[popupIndex]) return undefined
    const T = sidebarText.quest
    const list: PopupAction[] = []
    const push = (label: string, onClick: () => void) =>
      list.push({ label, onClick, primary: list.length === 0 })
    const endMenu = () => {
      if (quest?.scenicId) push(T.exploreScenic, () => popupHandlers.current.scenic())
      for (const leg of otherLegs)
        push(T.otherLeg(legLabel(activeMap, leg)), () => popupHandlers.current.leg(leg))
      push(T.home, () => popupHandlers.current.home())
    }
    const isTemple = pinKind(places[popupIndex]) === "mondop"
    if (quest && isTemple) {
      // วัดพระพุทธบาท: จุดหมายของขาไป เลือกได้ว่าจะไปไหนต่อ
      if (pausedHere && popupIndex !== lastStop) push(T.resume, () => popupHandlers.current.resume())
      endMenu()
    } else if (pausedHere) {
      // จุดสุดท้ายของขาไป: เดินทางต่อไปยังวัดพระพุทธบาท
      if (popupIndex !== lastStop || (quest && simLeg === "outbound" && templeIndex !== null))
        push(T.resume, () => popupHandlers.current.resume())
      else if (quest) {
        for (const leg of otherLegs)
          push(T.otherLeg(legLabel(activeMap, leg)), () => popupHandlers.current.leg(leg))
        push(T.home, () => popupHandlers.current.home())
      }
    }
    return list.length > 0 ? list : undefined
  }, [popupIndex, isScenic, places, quest, pausedHere, lastStop, otherLegs.join(), simLeg, templeIndex, activeMap])
  // เริ่มจำลองจากต้นทาง: ถ้ามีสถานที่ที่จุดเริ่มต้น ให้เปิดข้อมูลให้อ่านก่อนออกเดินทาง
  const [autoStart, setAutoStart] = useState(false)
  const beginJourney = () => {
    // มือถือแนวตั้ง: พับแผงลงเพื่อให้เห็นแผนที่ระหว่างจำลอง
    if (window.matchMedia("(max-width: 767px) and (min-height: 501px)").matches)
      setStoryExpanded(false)
    setFollowJourney(true)
    setSimulation(true)
    progressRef.current = 0
    setProgress(0)
    // สถานที่ต้นทาง (จุดแวะแรก ห่างจากต้นเส้นไม่เกิน 3%): หยุดแสดงชื่อก่อนออกเดินทางจริง
    let first = -1
    journey.stopProgress.forEach((value, index) => {
      if (
        Number.isFinite(value) &&
        value <= 0.03 &&
        visibleStopsRef.current.has(index) &&
        (first < 0 || value < journey.stopProgress[first])
      )
        first = index
    })
    if (first >= 0) {
      progressRef.current = journey.pauseProgress[first]
      setProgress(progressRef.current)
      setSelected(first)
      dwellUntilRef.current = performance.now() + stopPauseSeconds * 1000
    } else setSelected(journey.frame(0).stop)
    setPlaying(true)
  }
  useEffect(() => {
    if (!autoStart) return
    setAutoStart(false)
    beginJourney()
  }, [autoStart, journey, visiblePlaceIndexes])
  const toggleJourney = () => {
    setPopupIndex(null)
    if (!playing) {
      // จากบทพระพุทธบาท ให้กลับสู่เส้นทางก่อนจำลอง
      const startSelected = isScenic ? null : selected
      setChapter(2)
      setShowPlaces(true)
      setShowRoutes(true)
      setLegs((current) =>
        questIdRef.current
          ? { outbound: false, return: false, second: false, secondReturn: false, [simLeg]: true }
          : { ...current, outbound: true },
      )
      if (!simulation || progressRef.current >= 1) {
        setFollowJourney(true)
        const startProgress =
          startSelected === null ? 0 : journey.pauseProgress[startSelected]
        progressRef.current =
          progressRef.current >= 1 || !Number.isFinite(startProgress)
            ? 0
            : startProgress
        setProgress(progressRef.current)
        if (progressRef.current === 0) {
          setAutoStart(true)
          return
        }
      }
      setSimulation(true)
      setSelected(journey.frame(progressRef.current).stop)
    }
    setPlaying(!playing)
  }
  const closePlace = () => {
    setPopupIndex(null)
    setSelected(null)
    setPlaying(false)
    setSimulation(false)
  }
  const chooseMapLayout = (layout: MapLayout) => {
    if (normalizeBasemap(layout) !== basemap) setMapStatus("loading")
    setBasemap(layout)
  }
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setCopyError(false)
    } catch {
      setCopyError(true)
    }
  }
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await appRef.current?.requestFullscreen()
    } catch {
      setFullscreenError(true)
      window.setTimeout(() => setFullscreenError(false), 4000)
    }
  }
  // ส่วนตัวกรอง (ใช้ทั้งหน้าสำรวจอิสระและหน้าเส้นทางที่เลือก)
  const booksFilter =
    !isScenic && activeMap.books.length > 1 ? (
                  <fieldset className="route-book-filter">
                    <legend>{sidebarText.booksHeading}</legend>
                    {activeMap.books.map((book) => {
                      const count = [...activeMap.places, ...activeMap.scenicPlaces].filter(
                        (item) => item.book === book,
                      ).length
                      return (
                        <label key={book} className="route-book-option">
                          <input
                            type="checkbox"
                            checked={!hiddenBooks.includes(book)}
                            onChange={() =>
                              setHiddenBooks((current) => toggleValue(current, book))
                            }
                          />
                          <span className="route-book-name">
                            {book === "สร้างเส้นทาง"
                              ? sidebarText.presumedRoute
                              : book}
                          </span>
                          <span className="text-muted-foreground">({count})</span>
                        </label>
                      )
                    })}
                    {hiddenBooks.length > 0 && (
                      <button
                        type="button"
                        className="sensory-filter-clear"
                        onClick={() => setHiddenBooks([])}
                      >
                        {sidebarText.showAllBooks}
                      </button>
                    )}
                  </fieldset>
    ) : null
  const placeSearchField = (
                  <input
                    type="search"
                    aria-label={sidebarText.searchLabel}
                    placeholder={sidebarText.searchPlaceholder}
                    value={placeSearch}
                    onChange={(event) => setPlaceSearch(event.target.value)}
                    className="route-place-search"
                  />
  )
  const sensoryFilterPanel = (
                  <div
                    className="sensory-filter"
                    role="group"
                    aria-label={sidebarText.sensoryHeading}
                  >
                    <div className="sensory-filter-heading">
                      <span className="story-field-label">
                        {sidebarText.sensoryHeading}
                      </span>
                      {sensoryFilterActive && (
                        <button
                          type="button"
                          className="sensory-filter-clear"
                          onClick={() => setSensoryFilter(emptySensoryFilter)}
                        >
                          {sidebarText.sensoryClear}
                        </button>
                      )}
                    </div>
                    <fieldset className="sensory-filter-group">
                      <legend>{sidebarText.sensoryCount}</legend>
                      {/* แถบเลื่อน 2 หัว: จำนวนประสาทสัมผัสต่ำสุด–สูงสุดของสถานที่ */}
                      <div
                        className="sensory-range"
                        style={
                          {
                            "--from": `${(countMin / 5) * 100}%`,
                            "--to": `${(countMax / 5) * 100}%`,
                          } as React.CSSProperties
                        }
                      >
                        <input
                          type="range"
                          min={0}
                          max={5}
                          step={1}
                          value={countMin}
                          aria-label={sidebarText.sensoryRangeMin}
                          onChange={(event) =>
                            setCountRange(Math.min(Number(event.target.value), countMax), countMax)
                          }
                        />
                        <input
                          type="range"
                          min={0}
                          max={5}
                          step={1}
                          value={countMax}
                          aria-label={sidebarText.sensoryRangeMax}
                          onChange={(event) =>
                            setCountRange(countMin, Math.max(Number(event.target.value), countMin))
                          }
                        />
                      </div>
                      <div className="sensory-range-ticks" aria-hidden="true">
                        {[0, 1, 2, 3, 4, 5].map((value) => (
                          <span
                            key={value}
                            className={value >= countMin && value <= countMax ? "is-in" : undefined}
                          >
                            {value}
                          </span>
                        ))}
                      </div>
                      <p className="sensory-range-summary">
                        {sidebarText.sensoryRange(countMin, countMax, countRangeTotal)}
                      </p>
                    </fieldset>
                    <fieldset className="sensory-filter-group">
                      <legend>{sidebarText.sensoryType}</legend>
                      <div className="sensory-filter-options is-type">
                        {sensoryItems.map(
                          ({ type, label, description, Icon }, optionIndex) => (
                            <label
                              key={type}
                              className="sensory-chip"
                              title={`${label} · ${description} · ${sidebarText.placeCount(sensoryTypeTotals[optionIndex])}`}
                            >
                              <input
                                type="checkbox"
                                checked={sensoryFilter.senses.includes(type)}
                                onChange={() =>
                                  setSensoryFilter((current) => ({
                                    ...current,
                                    senses: toggleValue(current.senses, type),
                                  }))
                                }
                              />
                              <Icon size={15} aria-hidden="true" />
                              <span className="sensory-chip-label">
                                {label}
                              </span>
                              <span className="sensory-chip-total">
                                {sensoryTypeTotals[optionIndex]}
                              </span>
                            </label>
                          ),
                        )}
                      </div>
                      {sensoryFilter.senses.length > 1 && (
                        <div
                          className="sensory-filter-mode"
                          role="radiogroup"
                          aria-label={sidebarText.sensoryModeLabel}
                        >
                          {(
                            [
                              ["any", sidebarText.sensoryAny],
                              ["all", sidebarText.sensoryAll],
                            ] as const
                          ).map(([mode, text]) => (
                            <button
                              key={mode}
                              type="button"
                              role="radio"
                              aria-checked={sensoryFilter.mode === mode}
                              className={
                                sensoryFilter.mode === mode
                                  ? "is-selected"
                                  : undefined
                              }
                              onClick={() =>
                                setSensoryFilter((current) => ({
                                  ...current,
                                  mode,
                                }))
                              }
                            >
                              {text}
                            </button>
                          ))}
                        </div>
                      )}
                    </fieldset>
                  </div>
  )
  // ===== หน้าเส้นทางที่เลือกจากหน้าหลัก: แผงซ้าย =====
  const questRouteStage = quest !== null && chapter === 2
  const legModes = (leg: RouteLeg) =>
    (leg === "outbound"
      ? activeMap.journey.map((segment) => segment.mode)
      : activeMap.segments.filter((segment) => segment.leg === leg).map((segment) => segment.mode)
    ).filter((mode, position, all) => position === 0 || all[position - 1] !== mode)
  const visibleLegPlaceCount = places.filter((item) => legs[placeLeg(item)]).length
  const filtering = sensoryFilterActive || hiddenBooks.length > 0 || placeSearch.trim() !== ""
  const questHeading = quest && (
    <div
      className="story-panel-heading quest-head"
      style={
        {
          "--route": quest.route.color,
          "--era": summaryStyle.eraColors[quest.eraIndex],
        } as React.CSSProperties
      }
    >
      <div className="quest-head-top">
        <button type="button" className="quest-back" onClick={() => chooseChapter(0)}>
          <sidebarIcons.previous size={18} aria-hidden="true" />
          {sidebarText.quest.home}
        </button>
        <span className="quest-era">{homeText.eraLabel(quest.eraIndex + 1)}</span>
      </div>
      <p className="quest-kicker">{sidebarText.quest.kicker(quest.number, quests.length)}</p>
      <h1 className="story-panel-title quest-title">
        <RichText text={quest.route.name} />
      </h1>
      {quest.teaser && <p className="quest-head-teaser"><RichText text={quest.teaser} /></p>}
    </div>
  )
  const questContent = quest && (
    <div
      id="story-content"
      className="story-panel-content quest-content"
      style={{ "--route": quest.route.color } as React.CSSProperties}
    >
      {questLegs.length > 0 && (
        <section className="quest-legs" aria-labelledby="quest-legs-title">
          <h2 id="quest-legs-title" className="quest-section-title">
            {sidebarText.quest.legsTitle}
          </h2>
          <div className="quest-leg-list" role="radiogroup" aria-labelledby="quest-legs-title">
            {questLegs.map((leg, position) => (
              <button
                key={leg}
                type="button"
                role="radio"
                aria-checked={leg === simLeg}
                className={leg === simLeg ? "quest-leg is-selected" : "quest-leg"}
                onClick={() => leg !== simLeg && chooseLeg(leg)}
              >
                <span className="quest-leg-index" aria-hidden="true">
                  {position + 1}
                </span>
                <span className="quest-leg-text">
                  <span className="quest-leg-name">{legLabel(activeMap, leg)}</span>
                  <span className="quest-leg-meta">
                    <span className="quest-leg-modes">
                      {legModes(leg).map((mode, index) => (
                        <span
                          key={`${mode}-${index}`}
                          title={travelModeLabel[mode].text}
                          style={{ borderColor: travelModeColors[mode] }}
                        >
                          {travelModeLabel[mode].icon}
                        </span>
                      ))}
                    </span>
                    {sidebarText.quest.legStops(
                      activeMap.places.filter((item) => placeLeg(item) === leg && !item.mentioned).length,
                    )}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="quest-stops" aria-labelledby="quest-stops-title">
        <div className="quest-stops-head">
          <h2 id="quest-stops-title" className="quest-section-title">
            {sidebarText.quest.stopsTitle}
          </h2>
          <span>
            {filtering
              ? sidebarText.placeCountFiltered(listedPlaces.length, visibleLegPlaceCount)
              : sidebarText.placeCount(listedPlaces.length)}
          </span>
        </div>
        <ol className="quest-timeline">
          {listedPlaces.map(({ item, index }, position) => {
            const stopAt = journey.pauseProgress[index]
            const passed =
              simulation && Number.isFinite(stopAt) && progress >= stopAt - 0.000001
            const isTemple = pinKind(item) === "mondop"
            return (
              <li
                key={`${item.name}-${index}`}
                className={[
                  "quest-stop",
                  selected === index ? "is-current" : passed ? "is-passed" : "",
                  item.mentioned ? "is-mentioned" : "",
                  isTemple ? "is-temple" : "",
                ].join(" ")}
              >
                <button
                  type="button"
                  onClick={() => selectPlace(index)}
                  aria-current={selected === index ? "location" : undefined}
                >
                  <span className="quest-stop-node" aria-hidden="true">
                    {isTemple ? (
                      <span dangerouslySetInnerHTML={{ __html: mondopSvg }} />
                    ) : item.mentioned ? null : (
                      typeof item.order === "number" ? item.order : position + 1
                    )}
                  </span>
                  <span className="quest-stop-name">{item.name}</span>
                  {item.mentioned && (
                    <span className="quest-stop-tag">{sidebarText.quest.mentioned}</span>
                  )}
                </button>
              </li>
            )
          })}
        </ol>
        {listedPlaces.length === 0 && (
          <p className="py-4 fs-md text-muted-foreground">
            {sensoryFilterActive ? sidebarText.noMatchSensory : sidebarText.noMatch}
          </p>
        )}
      </section>
      <details className="quest-filters" open={filtering || undefined}>
        <summary>
          {sidebarText.quest.filters}
          {filtering && <span className="quest-filters-on">{sidebarText.quest.filtering}</span>}
        </summary>
        <div className="quest-filters-body">
          {placeSearchField}
          {booksFilter}
          {sensoryFilterPanel}
        </div>
      </details>
    </div>
  )
  return (
    <div ref={appRef} className="story-application" translate="no">
      <header className="story-header">
        <a
          href="#"
          onClick={(event) => {
            event.preventDefault()
            chooseChapter(0)
          }}
          className="story-brand"
          aria-label={headerText.homeLabel}
        >
          <span className="story-brand-logos">
            {headerLogos.map((logo) => (
              <img key={logo.src} src={logo.src} alt={logo.alt} />
            ))}
          </span>
          <div>
            <div className="story-brand-title text-primary">
              {headerText.title}
            </div>
            <div className="story-brand-subtitle hidden text-muted-foreground lg:block">
              <span className="fg-inline-bold" data-fge-id="fge-226">
                {headerText.subtitle}
              </span>
            </div>
          </div>
        </a>
        <div className="flex items-center gap-1">
          {chapter !== 0 && (
            <button
              onClick={() => chooseChapter(0)}
              className="story-icon-button"
              aria-label={headerText.home}
            >
              <headerIcons.home size={19} />
              <span className="hidden fs-base lg:inline">{headerText.home}</span>
            </button>
          )}
          <button
            onClick={() => setModal("about")}
            className="story-icon-button"
            aria-label={headerText.about}
          >
            <headerIcons.about size={20} />
            <span className="hidden fs-base lg:inline">{headerText.about}</span>
          </button>
          <button
            onClick={() => {
              setCopied(false)
              setCopyError(false)
              setModal("share")
            }}
            className="story-icon-button"
            aria-label={headerText.share}
          >
            <headerIcons.share size={19} />
          </button>
        </div>
      </header>
      {chapter === 0 ? (
        <HomePage
          onChooseChapter={chooseChapter}
          onStartQuest={startQuest}
        />
      ) : (
      <div className="story-workspace">
        <aside
          className={storyExpanded ? "story-panel is-expanded" : "story-panel"}
          aria-label={sidebarText.panelLabel}
        >
          <button
            className="story-sheet-handle"
            onClick={() => setStoryExpanded(!storyExpanded)}
            aria-expanded={storyExpanded}
            aria-controls="story-content"
            aria-label={storyExpanded ? sidebarText.collapseLabel : sidebarText.expandLabel}
          >
            <span />
            <span className="fs-xs text-muted-foreground">
              {storyExpanded ? sidebarText.collapse : sidebarText.expand}
            </span>
          </button>
          {questRouteStage ? questHeading : (
          <div className="story-panel-heading">
            <div className="mb-2 flex items-center justify-between fs-sm tracking-wide text-muted-foreground">
              <span>
                {place
                  ? typeof place.order === "number"
                    ? sidebarText.orderOf(place.order, places.length)
                    : place.order === null
                      ? sidebarText.extraPoint(places.length)
                      : sidebarText.stopOf(selected! + 1, places.length)
                  : quest
                    ? isScenic
                      ? sidebarText.quest.scenicKicker
                      : sidebarText.quest.kicker(quest.number, quests.length)
                    : sidebarText.kicker}
              </span>
            </div>
            <h1 className="story-panel-title text-primary">
              {place
                ? place.name
                : quest
                  ? isScenic
                    ? sidebarText.quest.scenicTitle
                    : quest.route.name
                  : sidebarText.title}
            </h1>
            {!place && (
              <p className="mt-1 fs-md leading-6 text-muted-foreground">
                <span className="fg-inline-bold" data-fge-id="fge-1020">
                  {quest
                    ? isScenic
                      ? sidebarText.quest.scenicHint(quest.route.name)
                      : <RichText text={quest.teaser ?? ""} />
                    : <RichText text={sidebarText.subtitle} />}
                </span>
              </p>
            )}
          </div>
          )}
          {questRouteStage ? questContent : (
          <div id="story-content" className="story-panel-content">
            {quest && (
              <div className="quest-bar">
                <button
                  type="button"
                  className="quest-back"
                  onClick={isScenic ? backToQuestRoute : () => chooseChapter(0)}
                >
                  <sidebarIcons.previous size={18} aria-hidden="true" />
                  {isScenic ? sidebarText.quest.backToRoute : sidebarText.quest.home}
                </button>
                {/* ขั้นของภารกิจ: ออกเดินทาง → ถึงพระพุทธบาท → สำรวจรมณียสถาน */}
                <ol className="quest-steps" aria-label={sidebarText.quest.stepsLabel}>
                  {sidebarText.quest.steps.map((step, index) => {
                    const current = isScenic ? 2 : progress >= 1 && simulation ? 1 : 0
                    if (index === 2 && !quest.scenicId) return null
                    return (
                      <li
                        key={step}
                        className={
                          index === current ? "is-current" : index < current ? "is-done" : undefined
                        }
                        aria-current={index === current ? "step" : undefined}
                      >
                        <span aria-hidden="true">{index + 1}</span>
                        {step}
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
            {!quest && (<>
            <label className="story-field-label" htmlFor="story-chapter">
              {sidebarText.chapterLabel}
            </label>
            <select
              id="story-chapter"
              value={chapter}
              onChange={(event) => chooseChapter(Number(event.target.value))}
              className="story-select"
            >
              {chapters.map((item, index) => (
                <option key={item.name} value={index}>
                  {item.name}
                </option>
              ))}
            </select>
            </>)}
            {isSummary && (
              <SummaryPanel
                selectedEdgeId={selectedEdgeId}
                onSelectEdge={(id) => {
                  setSelectedEdgeId(id)
                  // มือถือแนวตั้ง: พับแผงลงเพื่อให้เห็นแผนที่และรายละเอียดเต็มที่
                  if (window.matchMedia("(max-width: 767px) and (min-height: 501px)").matches)
                    setStoryExpanded(false)
                  const index = summaryEdges.findIndex((edge) => edge.id === id)
                  if (index >= 0) mapActions.current?.focus(index)
                }}
              />
            )}
            {(chapter === 2 || isScenic) && (
              <section
                className="pilgrimage-map-section"
                aria-label={isScenic ? sidebarText.scenicHeading : sidebarText.routeSectionLabel}
              >
                {!quest && (<>
                <h2 className="story-field-label flex items-center gap-2">
                  {isScenic ? (
                    <>
                      <sidebarIcons.scenic size={16} /> {sidebarText.scenicHeading}
                    </>
                  ) : (
                    <>
                      <sidebarIcons.route size={16} /> {sidebarText.routeHeading}
                    </>
                  )}
                </h2>
                {isScenic && (
                  <p className="mt-2 fs-md leading-6 text-muted-foreground">
                    {sidebarText.scenicNote}
                  </p>
                )}
                <fieldset className="route-toggle-list">
                  <legend>{sidebarText.showOnMap}</legend>
                  {pilgrimageMapEras.map((mapEra) => {
                    const eraRoutes = (isScenic ? scenicMaps : pilgrimageMaps).filter(
                      (item) => item.era === mapEra,
                    )
                    if (eraRoutes.length === 0) return null
                    return (
                      <div key={mapEra} className="route-toggle-era">
                        <span className="route-toggle-era-name">{mapEra}</span>
                        {eraRoutes.map((item) => {
                          const checked = areaVisibleIds.includes(item.id)
                          const onlyOne = checked && areaVisibleIds.length === 1
                          return (
                            <label
                              key={item.id}
                              className={
                                !item.available
                                  ? "route-toggle is-unavailable"
                                  : item.id === displayMap.id
                                    ? "route-toggle is-active"
                                    : "route-toggle"
                              }
                              title={
                                !item.available
                                  ? sidebarText.noData
                                  : onlyOne
                                    ? sidebarText.atLeastOne
                                    : undefined
                              }
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={onlyOne || !item.available}
                                onChange={() => toggleRouteVisible(item.id)}
                                style={{ accentColor: item.color }}
                              />
                              <span
                                className="route-toggle-swatch"
                                style={{ background: item.color }}
                                aria-hidden="true"
                              />
                              <span className="route-toggle-name">
                                {item.name}
                                {!item.available && (
                                  <span className="route-toggle-note"> · {sidebarText.noData}</span>
                                )}
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    )
                  })}
                </fieldset>
                <label
                  className="mt-4 block fs-sm text-muted-foreground"
                  htmlFor="pilgrimage-map"
                >
                  {isScenic
                    ? sidebarText.detailScenic
                    : sidebarText.detailRoute}
                </label>
                <select
                  id="pilgrimage-map"
                  value={displayMap.id}
                  className="story-select"
                  onChange={(event) => focusRoute(event.target.value)}
                >
                  {areaMaps
                    .filter((item) => areaVisibleIds.includes(item.id))
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>
                </>)}
                {!isScenic && activeMap.segments.length > 0 && (
                  <fieldset className="route-leg-toggle">
                    <legend>{sidebarText.legsHeading}</legend>
                    {(
                      [
                        ["outbound", "map-legend-line"],
                        ["return", "map-legend-line is-dotted"],
                        ["second", "map-legend-line is-dashdot"],
                        ["secondReturn", "map-legend-line is-dotdash"],
                      ] as const
                    )
                      // แสดงเฉพาะช่วงที่เส้นทางนี้มีข้อมูล
                      .filter(
                        ([leg]) =>
                          activeMap.segments.some((segment) => segment.leg === leg) ||
                          activeMap.places.some((item) => placeLeg(item) === leg),
                      )
                      .map(([leg, lineClass]) => (
                        <label key={leg} className="route-leg-option">
                          <input
                            type="checkbox"
                            checked={legs[leg]}
                            onChange={() =>
                              setLegs((current) => ({
                                ...current,
                                [leg]: !current[leg],
                              }))
                            }
                          />
                          <span
                            className={lineClass}
                            style={{ color: activeMap.color }}
                            aria-hidden="true"
                          />
                          {legLabel(activeMap, leg)}
                          <span className="text-muted-foreground">
                            ({activeMap.places.filter((item) => placeLeg(item) === leg).length})
                          </span>
                        </label>
                      ))}
                  </fieldset>
                )}
                {booksFilter}
                <div className="route-places">
                  <div className="flex items-center justify-between">
                    <h3 className="story-field-label">
                      {isScenic
                        ? sidebarText.scenicPlaces
                        : sidebarText.routePlaces}
                    </h3>
                    <span className="fs-sm text-muted-foreground">
                      {sensoryFilterActive
                        ? sidebarText.placeCountFiltered(visiblePlaceIndexes.length, places.length)
                        : sidebarText.placeCount(places.length)}
                    </span>
                  </div>
                  {placeSearchField}
                  {sensoryFilterPanel}
                  <ol className="story-stops route-stops-list">
                    {listedPlaces.map(({ item, index }, position) => (
                        <Fragment key={`${item.name}-${index}`}>
                        {!isScenic &&
                          new Set(activeMap.places.map(placeLeg)).size > 1 &&
                          (position === 0 ||
                            placeLeg(listedPlaces[position - 1].item) !==
                              placeLeg(item)) && (
                            <li className="route-leg-heading" aria-hidden="true">
                              {legLabel(activeMap, placeLeg(item))}
                            </li>
                          )}
                        <li>
                          <button
                            onClick={() => selectPlace(index)}
                            aria-pressed={selected === index}
                            className={
                              selected === index
                                ? "story-stop is-selected"
                                : "story-stop"
                            }
                          >
                            <span className="story-stop-number">
                              {item.order === null
                                ? "—"
                                : String(item.order ?? index + 1).padStart(
                                    2,
                                    "0",
                                  )}
                            </span>
                            <span className="flex-1 text-left">
                              <span className="block fs-base">
                                {item.name}
                              </span>
                            </span>
                            <sidebarIcons.listArrow size={16} />
                          </button>
                        </li>
                        </Fragment>
                      ))}
                  </ol>
                  {listedPlaces.length === 0 && (
                    <p className="py-4 fs-md text-muted-foreground">
                      {sensoryFilterActive
                        ? sidebarText.noMatchSensory
                        : sidebarText.noMatch}
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>
          )}
          {simulation && (
            <section
              className="simulation-controls"
              aria-label={sidebarText.simulationLabel}
            >
              {/* หน้าเส้นทางที่เลือก: จบช่วงการเดินทางนี้แล้ว */}
              {questRouteStage && progress >= 1 && (
                <div className="quest-leg-end">
                  <strong>{sidebarText.quest.legDone(legLabel(activeMap, simLeg))}</strong>
                  <div>
                    {quest?.scenicId && simLeg === "outbound" && (
                      <button type="button" className="is-primary" onClick={enterQuestScenic}>
                        {sidebarText.quest.exploreScenic}
                      </button>
                    )}
                    {otherLegs.map((leg) => (
                      <button
                        key={leg}
                        type="button"
                        className={
                          !(quest?.scenicId && simLeg === "outbound") && leg === otherLegs[0]
                            ? "is-primary"
                            : undefined
                        }
                        onClick={() => chooseLeg(leg, true)}
                      >
                        {sidebarText.quest.otherLeg(legLabel(activeMap, leg))}
                      </button>
                    ))}
                    <button type="button" onClick={() => chooseChapter(0)}>
                      {sidebarText.quest.home}
                    </button>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 fs-sm">
                <span className="font-semibold text-primary">
                  {progress >= 1
                    ? sidebarText.arrived
                    : journeyFrame
                      ? `${travelModeLabel[journeyFrame.mode].icon} ${travelModeLabel[journeyFrame.mode].text}`
                      : ""}
                </span>
                <span className="text-muted-foreground">
                  {Math.round(progress * 100)}% ·{" "}
                  {journeyFrame?.kilometers.toFixed(1)} {sidebarText.kilometers}
                </span>

              </div>
              <input
                type="range"
                min="0"
                max="1000"
                value={Math.round(progress * 1000)}
                aria-label={sidebarText.timelineLabel}
                onChange={(event) => {
                  setPlaying(false)
                  progressRef.current = Number(event.target.value) / 1000
                  setProgress(progressRef.current)
                  const frame = journey.frame(progressRef.current)
                  setSelected(frame.stop)
                  if (followJourney) mapActions.current?.follow(frame.position)
                }}
                className="simulation-timeline"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex min-h-9 items-center gap-2 fs-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={followJourney}
                    onChange={(event) => setFollowJourney(event.target.checked)}
                    className="accent-[#22543e]"
                  />
                  {sidebarText.follow}
                </label>
                {/* ความเร็วการจำลอง: ปุ่มแตะเลือก (ใช้ง่ายบนโทรศัพท์กว่ารายการแบบดึงลง) */}
                <div
                  className="speed-picker"
                  role="radiogroup"
                  aria-label={sidebarText.speedLabel}
                >
                  {[0.25, 0.5, 1, 1.5, 2].map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={speed === value}
                      aria-label={sidebarText.speed(value)}
                      className={speed === value ? "is-selected" : undefined}
                      onClick={() => setSpeed(value)}
                    >
                      {value}×
                    </button>
                  ))}
                </div>
              </div>
              {/* เริ่มต้นใหม่ (ซ้าย) · ข้อมูลสถานที่ (ขวา) อยู่บรรทัดเดียวกัน */}
              <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <button
                  onClick={() => {
                    setPlaying(false)
                    progressRef.current = 0
                    setProgress(0)
                    setSelected(0)
                    if (followJourney)
                      mapActions.current?.follow(journey.frame(0).position)
                  }}
                  className="min-h-9 fs-sm text-primary underline"
                >
                  {sidebarText.restart}
                </button>
                <button
                  onClick={() => {
                    setPlaying(false)
                    if (selected !== null) setPopupIndex(selected)
                  }}
                  className="ml-auto min-h-9 fs-sm text-primary underline"
                >
                  {sidebarText.placeInfo}
                </button>
              </div>
            </section>
          )}
          {!isSummary && (
          <div className="story-playback">
            {quest && isScenic ? (
              <button
                onClick={() => chooseChapter(0)}
                className="story-play-button"
              >
                <sidebarIcons.finish size={17} aria-hidden="true" />
                <span>{sidebarText.quest.finish}</span>
              </button>
            ) : (
            <button
              onClick={toggleJourney}
              className="story-play-button"
              disabled={activeMap.journey.length === 0}
              title={
                activeMap.journey.length === 0
                  ? activeMap.segments.length === 0
                    ? sidebarText.noJourneyPointsOnly
                    : sidebarText.noJourney
                  : undefined
              }
            >
              {playing ? <sidebarIcons.pause size={17} /> : <sidebarIcons.play size={17} />}
              <span>
                {playing
                  ? sidebarText.pause
                  : simulation && progress < 1
                    ? sidebarText.resume
                    : quest
                      ? sidebarText.quest.play
                      : sidebarText.play}
              </span>
            </button>
            )}
            <button
              className="story-icon-button"
              onClick={() => stepPlace(-1)}
              disabled={visiblePlaceIndexes.length === 0}
              aria-label={sidebarText.previous}
            >
              <sidebarIcons.previous size={20} />
            </button>
            <span className="fs-sm tabular-nums text-muted-foreground">
              {selected === null
                ? "—"
                : places[selected].order === null
                  ? "—"
                  : (places[selected].order ?? selected + 1)}{" "}
              / {places.length}
            </span>
            <button
              className="story-icon-button"
              onClick={() => stepPlace(1)}
              disabled={visiblePlaceIndexes.length === 0}
              aria-label={sidebarText.next}
            >
              <sidebarIcons.next size={20} />
            </button>
          </div>
          )}
        </aside>
        {/* โทรศัพท์: ข้อมูลสถานที่เป็นแผ่นด้านล่างจอ */}
        {isPhone && !isSummary && chapter !== 0 && popupIndex !== null && places[popupIndex] && (
          <div className="phone-place-sheet" role="dialog" aria-label={places[popupIndex].name}>
            <MapPopupContent
              place={places[popupIndex]}
              onClose={closePopup}
              onOpenPhraPhutthabat={
                !isScenic && !quest && pinKind(places[popupIndex]) === "mondop"
                  ? openPhraPhutthabat
                  : undefined
              }
              actions={popupActions}
            />
          </div>
        )}
        <main
          className={
            popupIndex !== null || (isSummary && selectedEdgeId !== null)
              ? "story-map has-popup"
              : "story-map"
          }
          aria-label={mapText.regionLabel}
        >

          {visibleHistoricalMaps.length > 0 && (
            <div className="demo-map-disclaimer">
              {mapText.historicalNotice(visibleHistoricalMaps.length)}
            </div>
          )}
          {isSummary ? (
            <SummaryMap
              basemap={basemap}
              selectedEdgeId={selectedEdgeId}
              onSelectEdge={setSelectedEdgeId}
              actions={mapActions}
              onStatus={setMapStatus}
            />
          ) : null}
          {isSummary && <SummaryLegend />}
          {isSummary ? null : viewMode === "2d" ? (
            <GeographicMap
              historicalOpacity={historicalOpacity}
              visibleHistoricalMaps={visibleHistoricalMaps}
              key={displayMap.id}
              routeMap={mapRouteMap}
              passingStop={passingStop}
              basemap={basemap}
              selected={selected}
              onSelect={selectPlace}
              playing={playing}
              showPlaces={showPlaces}
              visiblePlaceIndexes={visiblePlaceIndexes}
              overlays={overlays}
              legs={legs}
              onSelectOverlay={selectOverlayPlace}
              showRoutes={showRoutes}
              attempt={mapAttempt}
              actions={mapActions}
              onStatus={setMapStatus}
              camera={camera}
              journeyFrame={journeyFrame}
              popupIndex={popupIndex}
              onPopupClose={closePopup}
              onOpenPhraPhutthabat={isScenic || quest ? undefined : openPhraPhutthabat}
              popupActions={popupActions}
              externalPopup={isPhone}
            />
          ) : (
            <Suspense fallback={<div className="h-full w-full" />}>
              <TerrainMap
                historicalOpacity={historicalOpacity}
                visibleHistoricalMaps={visibleHistoricalMaps}
                showMondop={showMondop}
                passingStop={passingStop}
                basemap={basemap}
                key={`${displayMap.id}:${mapAttempt}`}
                routeMap={mapRouteMap}
                overlays={overlays}
                legs={legs}
                onSelectOverlay={selectOverlayPlace}
                selected={selected}
                onSelect={selectPlace}
                showPlaces={showPlaces}
                visiblePlaceIndexes={visiblePlaceIndexes}
                showRoutes={showRoutes}
                actions={mapActions}
                onStatus={setMapStatus}
                camera={camera}
                journeyFrame={journeyFrame}
                popupIndex={popupIndex}
                onPopupClose={closePopup}
                onOpenPhraPhutthabat={isScenic || quest ? undefined : openPhraPhutthabat}
              popupActions={popupActions}
              externalPopup={isPhone}
                onExplore={exploreFreely}
                onBearing={setBearing}
              />
            </Suspense>
          )}
          <div className="story-map-topbar">
            <div className="story-map-primary-controls">
              {!isSummary && (
              <div className="story-map-switch" aria-label={mapText.viewSwitch}>
                {(["2d", "3d"] as const).map((mode) => (
                  <button
                    key={mode}
                    aria-pressed={viewMode === mode}
                    onClick={() => {
                      if (mode !== viewMode) {
                        setMapStatus("loading")
                        setViewMode(mode)
                      }
                    }}
                    className={
                      mode === viewMode ? "is-selected font-bold" : "font-bold"
                    }
                  >
                    {mode === "2d" ? (
                      <>
                        2D&nbsp;&nbsp;
                        <span
                          className="hidden sm:inline"
                          data-fge-id="fge-430"
                        />
                      </>
                    ) : (
                      <>
                        3D
                        <span
                          className="hidden sm:inline"
                          data-fge-id="fge-436"
                        />
                      </>
                    )}
                  </button>
                ))}
              </div>
              )}
              <div
                className="story-map-switch"
                role="group"
                aria-label={mapText.basemapSwitch}
              >
                <button
                  aria-label={mapText.topographyLabel}
                  title={mapText.topographyLabel}
                  aria-pressed={mapLayout === "topography"}
                  onClick={() => chooseMapLayout("topography")}
                  className={
                    mapLayout === "topography"
                      ? "is-selected story-basemap-button"
                      : "story-basemap-button"
                  }
                >
                  <mapIcons.topography size={17} />
                  <span className="hidden lg:inline">{mapText.topography}</span>
                </button>
                <button
                  aria-label={mapText.satelliteLabel}
                  title={mapText.satelliteLabel}
                  aria-pressed={mapLayout === "satellite"}
                  onClick={() => chooseMapLayout("satellite")}
                  className={
                    mapLayout === "satellite"
                      ? "is-selected story-basemap-button"
                      : "story-basemap-button"
                  }
                >
                  <mapIcons.satellite size={17} />
                  <span className="hidden lg:inline">{mapText.satellite}</span>
                </button>
              </div>
            </div>
            {!isSummary && (
            <div ref={layersRef} className="relative">
              <button
                onClick={() => setLayersOpen(!layersOpen)}
                aria-expanded={layersOpen}
                aria-label={mapText.tools}
                className="story-map-tool"
              >
                <mapIcons.tools size={19} />
              </button>
              {layersOpen && (
                <div className="story-tools-popover">
                  <div className="mb-2 fs-lg font-semibold">{mapText.toolsHeading}</div>
                  <details className="historical-map-category">
                    <summary>{mapText.historicalHeading}</summary>
                    <div className="historical-reference-list">
                      {historicalMaps.map((historicalMap) => (
                        <label
                          className="historical-layer-card"
                          key={historicalMap.id}
                        >
                          <img
                            src={historicalMap.image}
                            alt={historicalMap.alt}
                            className="historical-reference"
                          />
                          <span>{historicalMap.name}</span>
                          <input
                            type="checkbox"
                            aria-label={mapText.showLayer(historicalMap.name)}
                            checked={visibleHistoricalMaps.includes(
                              historicalMap.id,
                            )}
                            onChange={(event) =>
                              setVisibleHistoricalMaps((current) =>
                                event.target.checked
                                  ? [...current, historicalMap.id]
                                  : current.filter(
                                      (id) => id !== historicalMap.id,
                                    ),
                              )
                            }
                          />
                        </label>
                      ))}
                    </div>
                    <label className="block fs-md">
                      {mapText.opacity} {Math.round(historicalOpacity * 100)}%
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={Math.round(historicalOpacity * 100)}
                        onChange={(event) =>
                          setHistoricalOpacity(Number(event.target.value) / 100)
                        }
                        aria-label={mapText.opacityLabel}
                        className="mt-2 w-full accent-[#9d7837]"
                      />
                    </label>
                    <span className="historical-pending">
                      {mapText.historicalBadge}
                    </span>
                    <p>
                      {mapText.historicalNote}
                    </p>
                  </details>
                  <details className="historical-map-category">
                    <summary>{mapText.modelHeading}</summary>
                    <img
                      src={mapImages.mondopReference}
                      alt={mapText.modelImageAlt}
                      className="mondop-reference"
                    />
                    <label className="flex min-h-11 items-center justify-between fs-base">
                      {mapText.showModel}
                      <input
                        type="checkbox"
                        checked={showMondop}
                        onChange={(event) =>
                          setShowMondop(event.target.checked)
                        }
                      />
                    </label>
                    <button
                      className="min-h-11 fs-base text-primary underline"
                      onClick={() => {
                        setViewMode("3d")
                        setFollowJourney(false)
                        setShowMondop(true)
                        camera.current = {
                          latitude: mondopCoordinates.latitude,
                          longitude: mondopCoordinates.longitude,
                          zoom: 19,
                        }
                        setMapAttempt((value) => value + 1)
                        setMapStatus("loading")
                        setLayersOpen(false)
                      }}
                    >
                      {mapText.exploreModel}
                    </button>
                    <p>
                      {mapText.modelNote}
                    </p>
                  </details>
                  <label className="flex min-h-11 items-center justify-between fs-base">
                    {mapText.showPlaces}
                    <input
                      type="checkbox"
                      checked={showPlaces}
                      onChange={(event) => setShowPlaces(event.target.checked)}
                      className="size-4 accent-[#22543e]"
                    />
                  </label>
                  <label className="flex min-h-11 items-center justify-between fs-base">
                    {mapText.showRoutes}
                    <input
                      type="checkbox"
                      checked={showRoutes}
                      onChange={(event) => setShowRoutes(event.target.checked)}
                      className="size-4 accent-[#22543e]"
                    />
                  </label>
                  <div className="mt-2 border-t border-border pt-2">
                    <button
                      onClick={() => {
                        setShowPlaces(true)
                        if (isScenic) mapActions.current?.reset()
                        else chooseChapter(1)
                        setLayersOpen(false)
                      }}
                      className="flex min-h-11 w-full items-center gap-2 fs-base text-primary"
                    >
                      <mapIcons.goScenic size={17} /> {mapText.goScenic}
                    </button>
                    <button
                      onClick={() => {
                        setShowRoutes(true)
                        mapActions.current?.route()
                        setLayersOpen(false)
                      }}
                      className="flex min-h-11 w-full items-center gap-2 fs-base text-primary"
                    >
                      <mapIcons.zoomApproach size={17} /> {mapText.zoomApproach}
                    </button>
                    <button
                      onClick={toggleFullscreen}
                      className="flex min-h-11 w-full items-center gap-2 fs-base"
                    >
                      <mapIcons.fullscreen size={17} /> {mapText.fullscreen}
                    </button>
                  </div>
                  <p className="mt-2 fs-sm leading-5 text-muted-foreground">
                    {mapText.helpRotate}
                    <br />
                    {mapText.helpFollow}
                  </p>
                </div>
              )}
            </div>
            )}
          </div>
          {/* เข็มทิศ (เฉพาะ 3D): แสดงทิศที่กำลังหันหน้า · คลิกเพื่อหันกลับทิศเหนือ */}
          {viewMode === "3d" && !isSummary && (
            <MapCompass
              bearing={bearing}
              canRotate
              onReset={() => {
                setFollowJourney(false)
                mapActions.current?.north()
              }}
            />
          )}
          <div className="story-map-zoom">
            <button
              onClick={() => mapActions.current?.zoomIn()}
              aria-label={mapText.zoomIn}
            >
              <mapIcons.zoomIn size={20} />
            </button>
            <button
              onClick={() => mapActions.current?.zoomOut()}
              aria-label={mapText.zoomOut}
            >
              <mapIcons.zoomOut size={20} />
            </button>
            <button
              onClick={() => {
                closePlace()
                mapActions.current?.reset()
              }}
              aria-label={mapText.showAll}
              title={mapText.showAll}
            >
              <mapIcons.showAll size={19} />
            </button>
          </div>
          {!isSummary && (
          <div className="map-corner">
          {routeInfoEntry && infoOpen && (
            <RouteInfoCard
              info={routeInfoEntry}
              title={infoRoute.name}
              color={infoRoute.color}
              onClose={() => setInfoOpen(false)}
            />
          )}
          {routeInfoEntry && (
            <button
              type="button"
              className={infoOpen ? "map-info-toggle is-open" : "map-info-toggle"}
              aria-expanded={infoOpen}
              aria-label={routeInfoText.button}
              title={routeInfoText.button}
              onClick={() => {
                setInfoOpen(!infoOpen)
                setLegendOpen(false)
              }}
            >
              <mapIcons.routeInfo size={16} aria-hidden="true" />
              <span className="map-corner-label">{routeInfoText.button}</span>
            </button>
          )}
          <div
            className={[
              "story-map-legend",
              basemap === "topography" ? "is-topography" : "",
              legendOpen ? "is-open" : "",
            ].join(" ")}
          >
            <span className="flex items-center gap-1.5">
              <span
                className="map-legend-icon"
                dangerouslySetInnerHTML={{ __html: mondopSvg }}
              />
              {mapText.legend.phraPhutthabat}
            </span>
            {isScenic && (
              <span className="flex items-center gap-1.5">
                <span className="map-legend-icon">
                  <span
                    className="map-pin map-pin-scenic"
                    style={{ ["--pin-color" as string]: scenicLegendColor }}
                  />
                </span>
                {mapText.legend.scenic}
              </span>
            )}
            {/* บทพระพุทธบาท: แสดงเฉพาะพระพุทธบาท + รมณียสถาน */}
            {!isScenic && (
              <>
            <span className="flex items-center gap-1.5">
              <span className="map-legend-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={starSvgPath} fill="currentColor" />
                </svg>
              </span>
              {mapText.legend.major}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="map-legend-icon">
                <span
                  className="map-pin map-pin-dot"
                  style={{ ["--pin-color" as string]: "currentColor" }}
                />
              </span>
              {mapText.legend.waypoint}
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="map-legend-icon map-pin map-pin-mentioned"
                style={{ ["--pin-color" as string]: "currentColor" }}
                dangerouslySetInnerHTML={{ __html: mentionedSvg }}
              />
              {mapText.legend.mentioned}
            </span>
            {modeColored ? (
              // หน้าเส้นทางที่เลือก: สีเส้นตามพาหนะ
              [...new Set(
                activeMap.segments
                  .filter((segment) => legs[segment.leg])
                  .map((segment) => segment.mode),
              )].map((mode) => (
                <span key={mode} className="flex items-center gap-1.5">
                  <span
                    className="map-legend-line is-mode"
                    style={{ color: travelModeColors[mode] }}
                  />
                  {modeName(mode)}
                </span>
              ))
            ) : (
              <>
                {/* แสดงเฉพาะเส้นที่มีอยู่จริงในเส้นทางที่แสดง */}
                {(
                  [
                    ["outbound", mapText.legend.outbound, ""],
                    ["return", mapText.legend.return, " is-dotted"],
                  ] as const
                ).map(([leg, label, lineClass]) =>
                  legs[leg] &&
                  [activeMap, ...overlays.map(({ route }) => route)].some((route) =>
                    route.segments.some((segment) => segment.leg === leg),
                  ) ? (
                    <span key={leg} className="hidden items-center gap-1.5 sm:flex">
                      <span className={`map-legend-line${lineClass}`} />
                      {label}
                    </span>
                  ) : null,
                )}
                {(
                  [
                    ["second", "is-dashdot"],
                    ["secondReturn", "is-dotdash"],
                  ] as const
                ).flatMap(([leg, lineClass]) =>
                  legs[leg]
                    ? [
                        ...new Set(
                          [activeMap, ...overlays.map(({ route }) => route)]
                            .filter((route) =>
                              route.segments.some((segment) => segment.leg === leg),
                            )
                            .map((route) => legLabel(route, leg)),
                        ),
                      ].map((label) => (
                        <span key={`${leg}-${label}`} className="hidden items-center gap-1.5 sm:flex">
                          <span className={`map-legend-line ${lineClass}`} />
                          {label}
                        </span>
                      ))
                    : [],
                )}
              </>
            )}
              </>
            )}
          </div>
          <button
            type="button"
            className={legendOpen ? "story-legend-toggle is-open" : "story-legend-toggle"}
            aria-expanded={legendOpen}
            aria-label={mapText.legend.show}
            title={legendOpen ? mapText.legend.hide : mapText.legend.show}
            onClick={() => {
              setLegendOpen(!legendOpen)
              setInfoOpen(false)
            }}
          >
            <mapIcons.legend size={16} aria-hidden="true" />
            <span className="map-corner-label">
              {legendOpen ? mapText.legend.hide : mapText.legend.show}
            </span>
          </button>
          </div>
          )}
          {mapStatus === "loading" && (
            <div role="status" className="story-map-notice">
              <mapIcons.loading size={16} className="animate-spin" /> {mapText.loading}
            </div>
          )}
          {mapStatus === "error" && (
            <div role="alert" className="story-map-notice story-map-error">
              <span>
                {viewMode === "3d"
                  ? mapText.error3d
                  : mapText.error2d}
              </span>
              <button
                onClick={() => {
                  setMapStatus("loading")
                  setMapAttempt((previous) => previous + 1)
                }}
                className="text-primary underline"
              >
                {mapText.retry}
              </button>
              {viewMode === "3d" && (
                <button
                  onClick={() => {
                    setBasemap("satellite")
                    setViewMode("2d")
                  }}
                  className="text-primary underline"
                >
                  {mapText.back2d}
                </button>
              )}
            </div>
          )}
          {fullscreenError && (
            <div role="status" className="story-map-notice">
              {mapText.noFullscreen}
            </div>
          )}
        </main>
      </div>
      )}
      {modal &&
        createPortal(
          <div
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-[#17251f]/40 p-4 backdrop-blur-sm"
            onClick={() => setModal(null)}
          >
            <section
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="dialog-title"
              className="story-modal relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-2xl md:p-8"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                aria-label={modalText.close}
                onClick={() => setModal(null)}
                className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"
              >
                <modalIcons.close size={20} />
              </button>
              <div className="mb-3 fs-md text-muted-foreground"></div>
              <h2
                id="dialog-title"
                className="story-modal-title pr-8 font-semibold leading-relaxed"
              >
                {modal === "about"
                  ? modalText.about.title
                  : modal === "share"
                    ? modalText.share.title
                    : place?.name}
              </h2>
              {modal === "story" && place ? (
                <>
                  <div className="mt-3 flex items-center gap-2 fs-md text-muted-foreground">
                    <span>
                      {typeof place.order === "number"
                        ? sidebarText.orderOf(place.order, places.length)
                        : place.order === null
                          ? sidebarText.extraPoint(places.length)
                          : sidebarText.stopOf(selected! + 1, places.length)}
                    </span>
                  </div>
                  <h3 className="mt-5 font-serif fs-2xl leading-8 text-primary">
                    {place.title}
                  </h3>
                  {storyImages[place.name] && (
                    <>
                      <img
                        src={storyImages[place.name].src}
                        alt={storyImages[place.name].alt}
                        className="mt-5 h-48 w-full rounded-md object-cover"
                      />
                      {storyImages[place.name].caption && (
                        <div className="mt-2 fs-sm leading-5 text-muted-foreground">
                          {storyImages[place.name].caption}
                        </div>
                      )}
                    </>
                  )}
                  {place.text && (
                    <p className="mt-5 fs-lg leading-8 text-secondary-foreground">
                      {place.text}
                    </p>
                  )}
                  <p className="mt-4 flex items-center gap-1.5 fs-md tabular-nums text-muted-foreground">
                    <Navigation size={13} />
                    {place.coordinates[0].toFixed(4)}° N,{" "}
                    {place.coordinates[1].toFixed(4)}° E
                  </p>
                  <div className="mt-4 rounded-md bg-secondary p-3 fs-md leading-6 text-muted-foreground">
                    {modalText.story.disclaimer}
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <button
                      disabled={selected === 0}
                      onClick={() => selectPlace(selected! - 1)}
                      className="flex min-h-11 items-center gap-1 fs-md text-primary disabled:opacity-30"
                    >
                      <modalIcons.previous size={16} /> {modalText.story.previous}
                    </button>
                    <span className="fs-sm text-muted-foreground">
                      {place?.era ?? activeMap.era}
                    </span>
                    <button
                      disabled={selected === places.length - 1}
                      onClick={() => selectPlace(selected! + 1)}
                      className="flex min-h-11 items-center gap-1 fs-md text-primary disabled:opacity-30"
                    >
                      {modalText.story.next} <modalIcons.next size={16} />
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      setModal(null)
                      mapActions.current?.focus(selected!)
                    }}
                    className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 fs-base font-medium text-white"
                  >
                    <modalIcons.backToMap size={16} /> {modalText.story.backToMap}
                  </button>
                </>
              ) : modal === "about" ? (
                <>
                  <p className="mt-5 fs-lg leading-8 text-secondary-foreground">
                    <strong>{modalText.about.heading}</strong>
                  </p>
                  <div className="mt-5 space-y-3 rounded-md bg-secondary p-4 fs-base leading-7 text-secondary-foreground">
                    {modalText.about.sections.map((section) => (
                      <div key={section.title}>
                        <p>
                          <strong>{section.title}:</strong>
                        </p>
                        {section.paragraphs.map((paragraph) => (
                          <p key={paragraph}><RichText text={paragraph} /></p>
                        ))}
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      setModal(null)
                      chooseChapter(2)
                    }}
                    className="mt-5 flex min-h-11 items-center gap-2 fs-base font-semibold text-primary"
                  >
                    {modalText.about.start}
                    <modalIcons.start size={16} />
                  </button>
                </>
              ) : (
                <>
                  <p className="mt-5 fs-lg leading-7 text-secondary-foreground">
                    {modalText.share.text}
                  </p>
                  <input
                    readOnly
                    value={window.location.href}
                    aria-label={modalText.share.linkLabel}
                    onFocus={(event) => event.target.select()}
                    className="mt-5 w-full rounded-md border border-border bg-secondary p-3 fs-base"
                  />
                  <button
                    onClick={share}
                    className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary p-3 fs-lg text-white"
                  >
                    {copied ? <modalIcons.copied size={16} /> : <modalIcons.copy size={16} />}
                    {copied ? modalText.share.copied : modalText.share.copy}
                  </button>
                  {copyError && (
                    <p
                      role="status"
                      className="mt-3 fs-base text-muted-foreground"
                    >
                      {modalText.share.copyError}
                    </p>
                  )}
                </>
              )}
            </section>
          </div>,
          document.fullscreenElement || document.body,
        )}
    </div>
  )
}
