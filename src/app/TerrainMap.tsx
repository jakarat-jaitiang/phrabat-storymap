import { useEffect, useRef } from "react"
import { createRoot } from "react-dom/client"
import { Map, Marker, Popup, LngLatBounds, setWorkerUrl } from "maplibre-gl"
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"
import "maplibre-gl/dist/maplibre-gl.css"
import { viewBoundsPoints } from "./viewBounds"
import {
  type LegVisibility,
  type MapActions,
  type MapCamera,
  type MapStatus,
  type Place,
  type RouteOverlay,
} from "./App"
import { isPhraPhutthabat, type PilgrimageMap } from "./pilgrimageMaps"
import { pinKind, placeIconHtml, stackOffsets } from "./mapIcons"
import MapPopupContent, { type PopupAction } from "./MapPopupContent"
import { visibleMapCenterY, legendClearance } from "./phoneSheet"
import { mapText } from "../customize/05-map/text"
import { sidebarText } from "../customize/04-sidebar/text"
import type { GeoJSONSource } from "maplibre-gl"
import { travelModeLabel, type JourneyFrame } from "./journey"
import { historicalMaps, type HistoricalMap } from "./historicalMaps"
import { createMondop } from "./mondop"
import { basemaps, type Basemap } from "./basemaps"

// ระยะเว้นของ popup จากขอบแผนที่: ด้านบนมีปุ่มควบคุม ด้านล่างมีคำอธิบายสัญลักษณ์
const POPUP_MARGIN = { top: 80, bottom: 92, side: 16 }

setWorkerUrl(workerUrl)

type Coordinate = [number, number, number?]
type Props = {
  historicalOpacity: number
  visibleHistoricalMaps: string[]
  showMondop: boolean
  passingStop: number | null
  routeMap: PilgrimageMap
  overlays: RouteOverlay[]
  legs: LegVisibility
  onSelectOverlay: (routeId: string, index: number) => void
  selected: number | null
  showPlaces: boolean
  visiblePlaceIndexes: number[]
  showRoutes: boolean
  onSelect: (index: number) => void
  onStatus: (status: MapStatus) => void
  actions: React.RefObject<MapActions | null>
  camera: React.RefObject<MapCamera | null>
  journeyFrame: JourneyFrame | null
  popupIndex: number | null
  onPopupClose: () => void
  onOpenPhraPhutthabat?: () => void
  popupActions?: PopupAction[]
  externalPopup?: boolean
  onExplore: () => void
  // แจ้งมุมกล้อง (องศาจากทิศเหนือ) ให้เข็มทิศ
  onBearing?: (bearing: number) => void
  basemap: Basemap
}
const historicalCoordinates = (
  historicalMap: HistoricalMap,
): [[number, number], [number, number], [number, number], [number, number]] => {
  const [[south, west], [north, east]] = historicalMap.bounds
  return [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ]
}
const longitudeFirst = ([
  latitude,
  longitude,
]: Coordinate): [number, number] => [longitude, latitude]

// เส้นทางทั้งหมดที่แสดง (เส้นทางที่กำลังดู + เส้นทางที่ติ๊กเพิ่ม) เป็น GeoJSON
const routeFeatures = (
  active: PilgrimageMap,
  overlays: RouteOverlay[],
): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: [
    ...overlays.map(({ route }) => ({ route, active: false })),
    { route: active, active: true },
  ].flatMap(({ route, active: isActive }) =>
    route.segments
      .filter((segment) => segment.path.length > 1)
      .map((segment) => ({
        type: "Feature" as const,
        properties: { kind: segment.leg, color: segment.color ?? route.color, active: isActive },
        geometry: {
          type: "LineString" as const,
          coordinates: segment.path.map(longitudeFirst),
        },
      })),
  ),
})
const routeLineWidth = ["case", ["get", "active"], 4, 2.5] as unknown as number

function applyRouteVisibility(
  map: Map,
  state: { showRoutes: boolean; legs: LegVisibility },
) {
  const show = (visible: boolean) => (visible ? "visible" : "none")
  for (const id of ["route-shadow", "outbound"])
    map.setLayoutProperty(id, "visibility", show(state.showRoutes && state.legs.outbound))
  for (const id of ["return-shadow", "return"])
    map.setLayoutProperty(id, "visibility", show(state.showRoutes && state.legs.return))
  for (const id of ["second-shadow", "second"])
    map.setLayoutProperty(id, "visibility", show(state.showRoutes && state.legs.second))
  for (const id of ["second-return-shadow", "second-return"])
    map.setLayoutProperty(id, "visibility", show(state.showRoutes && state.legs.secondReturn))
}

export default function TerrainMap(props: Props) {
  const container = useRef<HTMLDivElement>(null)
  const instance = useRef<Map | null>(null)
  const current = useRef(props)
  current.current = props
  const markers = useRef<Marker[]>([])
  const traveler = useRef<Marker | null>(null)
  useEffect(() => {
    if (!container.current) return
    const { routeMap, camera, actions, onStatus } = current.current
    const { places } = routeMap
    const finalApproach = routeMap.journey[routeMap.journey.length - 1]?.path ?? []
    onStatus("loading")
    let map: Map
    let disposed = false
    let loaded = false
    const timeout = window.setTimeout(() => {
      if (!loaded && !disposed) onStatus("error")
    }, 20000)
    try {
      map = new Map({
        container: container.current,
        center: camera.current
          ? [camera.current.longitude, camera.current.latitude]
          : [100.65, 14.4],
        zoom: camera.current ? camera.current.zoom - 1 : 8,
        pitch: 55,
        bearing: -15,
        maxZoom: 20,
        maxPitch: 85,
        dragRotate: true,
        touchZoomRotate: true,
        touchPitch: true,
        attributionControl: { compact: true },
        style: {
          version: 8,
          sources: {
            imagery: {
              type: "raster",
              tileSize: 256,
              maxzoom: 18,
              tiles: [basemaps.satellite.tiles],
              attribution: basemaps.satellite.attribution,
            },
            topography: {
              type: "raster",
              tileSize: 256,
              maxzoom: 18,
              tiles: [basemaps.topography.tiles],
              attribution: basemaps.topography.attribution,
            },
            elevation: {
              type: "raster-dem",
              tileSize: 256,
              maxzoom: 15,
              encoding: "terrarium",
              tiles: [
                "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
              ],
              attribution:
                'ภูมิประเทศ: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener noreferrer">AWS Open Data Terrain Tiles</a>',
            },
            ...Object.fromEntries(
              historicalMaps.map((historicalMap) => [
                historicalMap.id,
                {
                  type: "image" as const,
                  url: historicalMap.image,
                  coordinates: historicalCoordinates(historicalMap),
                },
              ]),
            ),
            mondop: { type: "geojson", data: createMondop() },
            routes: {
              type: "geojson",
              data: routeFeatures(routeMap, current.current.overlays),
            },
          },
          terrain: { source: "elevation", exaggeration: 1 },
          layers: [
            {
              id: "imagery",
              type: "raster",
              source: "imagery",
              layout: {
                visibility:
                  current.current.basemap === "satellite" ? "visible" : "none",
              },
            },
            {
              id: "topography",
              type: "raster",
              source: "topography",
              layout: {
                visibility:
                  current.current.basemap === "topography" ? "visible" : "none",
              },
            },
            ...historicalMaps.map((historicalMap) => ({
              id: historicalMap.id,
              type: "raster" as const,
              source: historicalMap.id,
              layout: {
                visibility: current.current.visibleHistoricalMaps.includes(
                  historicalMap.id,
                )
                  ? "visible" as const
                  : "none" as const,
              },
              paint: {
                "raster-opacity": current.current.historicalOpacity,
                "raster-fade-duration": 0,
              },
            })),
            {
              id: "mondop",
              type: "fill-extrusion",
              source: "mondop",
              minzoom: 15,
              layout: {
                visibility: current.current.showMondop ? "visible" : "none",
              },
              paint: {
                "fill-extrusion-color": ["get", "color"],
                "fill-extrusion-base": ["get", "base"],
                "fill-extrusion-height": ["get", "height"],
                "fill-extrusion-opacity": 1,
              },
            },
            {
              id: "route-shadow",
              type: "line",
              source: "routes",
              filter: ["==", ["get", "kind"], "outbound"],
              paint: {
                "line-color": "#0d1f17",
                "line-width": ["case", ["get", "active"], 8, 6.5],
                "line-opacity": 0.5,
              },
            },
            {
              id: "second-shadow",
              type: "line",
              source: "routes",
              filter: ["==", ["get", "kind"], "second"],
              paint: {
                "line-color": "#0d1f17",
                "line-width": ["case", ["get", "active"], 8, 6.5],
                "line-opacity": 0.45,
              },
            },
            {
              id: "return-shadow",
              type: "line",
              source: "routes",
              filter: ["==", ["get", "kind"], "return"],
              paint: {
                "line-color": "#0d1f17",
                "line-width": ["case", ["get", "active"], 8, 6.5],
                "line-opacity": 0.4,
                "line-offset": 7,
              },
            },
            {
              id: "second-return-shadow",
              type: "line",
              source: "routes",
              filter: ["==", ["get", "kind"], "secondReturn"],
              paint: {
                "line-color": "#0d1f17",
                "line-width": ["case", ["get", "active"], 8, 6.5],
                "line-opacity": 0.4,
                "line-offset": 7,
              },
            },
            {
              id: "outbound",
              type: "line",
              source: "routes",
              filter: ["==", ["get", "kind"], "outbound"],
              paint: {
                "line-color": ["get", "color"],
                "line-width": routeLineWidth,
              },
            },
            {
              id: "second",
              type: "line",
              source: "routes",
              filter: ["==", ["get", "kind"], "second"],
              paint: {
                "line-color": ["get", "color"],
                "line-width": routeLineWidth,
                "line-dasharray": [3, 1.2, 0.6, 1.2],
              },
            },
            {
              id: "return",
              type: "line",
              source: "routes",
              filter: ["==", ["get", "kind"], "return"],
              layout: { "line-cap": "round" },
              paint: {
                "line-color": ["get", "color"],
                "line-width": routeLineWidth,
                "line-dasharray": [0.1, 2.5],
                "line-offset": 7,
              },
            },
            {
              id: "second-return",
              type: "line",
              source: "routes",
              filter: ["==", ["get", "kind"], "secondReturn"],
              layout: { "line-cap": "round" },
              paint: {
                "line-color": ["get", "color"],
                "line-width": routeLineWidth,
                "line-dasharray": [1.8, 1.6, 0.1, 1.6],
                "line-offset": 7,
              },
            },
          ],
        },
      })
    } catch {
      window.clearTimeout(timeout)
      onStatus("error")
      return
    }
    instance.current = map
    const explore = (event: { originalEvent?: Event }) => {
      if (event.originalEvent) current.current.onExplore()
    }
    map.on("dragstart", explore)
    map.on("rotatestart", explore)
    // ส่งมุมกล้องให้เข็มทิศ (ไม่เกินเฟรมละครั้ง)
    let bearingFrame = 0
    const reportBearing = () => {
      if (bearingFrame) return
      bearingFrame = requestAnimationFrame(() => {
        bearingFrame = 0
        current.current.onBearing?.(map.getBearing())
      })
    }
    map.on("rotate", reportBearing)
    map.once("load", reportBearing)
    // จอเล็ก: ย่อเครดิตแผนที่เป็นปุ่ม (i)
    map.once("load", () => {
      if (window.matchMedia("(max-width: 1023px), (max-height: 600px)").matches)
        map
          .getContainer()
          .querySelector(".maplibregl-ctrl-attrib")
          ?.classList.remove("maplibregl-compact-show")
    })
    map.on("pitchstart", explore)
    const duration = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900
    const bounds = (coordinates: Coordinate[]) =>
      coordinates.reduce(
        (result, point) => result.extend(longitudeFirst(point)),
        new LngLatBounds(),
      )
    const padding = () => {
      const { clientWidth: width, clientHeight: height } = map.getContainer()
      return {
        top: Math.min(40, height * 0.1),
        bottom: legendClearance(map.getContainer(), Math.min(40, height * 0.1)),
        left: Math.min(40, width * 0.1),
        right: Math.min(40, width * 0.1),
      }
    }
    const fit = (coordinates: Coordinate[]) => {
      const element = map.getContainer()
      if (element.clientWidth < 2 || element.clientHeight < 2) return
      map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 })
      map.fitBounds(bounds(coordinates), {
        padding: padding(),
        pitch: 50,
        bearing: -15,
        duration: duration(),
      })
    }
    actions.current = {
      zoomIn: () => map.zoomIn(),
      zoomOut: () => map.zoomOut(),
      reset: () => fit(viewBoundsPoints(routeMap, current.current.overlays, (leg) => current.current.legs[leg as keyof LegVisibility])),
      route: () => {
        if (finalApproach.length > 1) fit(finalApproach)
      },
      focusCoordinate: (position, zoom) =>
        map.easeTo({
          center: longitudeFirst(position),
          zoom,
          pitch: 60,
          padding: padding(),
          duration: duration(),
        }),
      follow: (position) =>
        map.jumpTo({ center: longitudeFirst(position), zoom: 12, pitch: 50 }),
      rotate: (degrees) =>
        map.rotateTo(map.getBearing() + degrees, { duration: duration() }),
      north: () => map.rotateTo(0, { duration: duration() }),
      focus: (index) =>
        map.easeTo({
          center: longitudeFirst(places[index].coordinates),
          zoom: isPhraPhutthabat(places[index]) ? 16 : routeMap.center ? 16.5 : 13,
          pitch: 60,
          padding: padding(),
          duration: duration(),
        }),
    }
    const updateLayers = () => {
      const state = current.current
      applyRouteVisibility(map, state)
    }
    const fitOnLoad = !camera.current
    // ไม่มีมุมกล้องเดิม: วางกล้องที่ข้อมูลทันที ไม่ต้องรอภาพแผนที่โหลดครบ
    // (เดิมรอ event "load" ซึ่งต้องรอทุกไทล์ อินเทอร์เน็ตช้าจะค้างที่มุมมองกว้างนาน)
    if (fitOnLoad) {
      const element = map.getContainer()
      if (element.clientWidth > 1 && element.clientHeight > 1) {
        const target = map.cameraForBounds(
          bounds(viewBoundsPoints(routeMap, current.current.overlays, (leg) => current.current.legs[leg as keyof LegVisibility])),
          { padding: padding(), bearing: -15 },
        )
        if (target) map.jumpTo({ ...target, pitch: 50, bearing: -15 })
      }
    }
    map.on("load", () => {
      if (disposed) return
      updateLayers()
      // ไม่มีมุมกล้องเดิม (เช่น เพิ่งเปลี่ยนบท): ซูมให้พอดีกับข้อมูล
      if (fitOnLoad) fit(viewBoundsPoints(routeMap, current.current.overlays, (leg) => current.current.legs[leg as keyof LegVisibility]))
    })
    map.on("idle", () => {
      loaded = true
      window.clearTimeout(timeout)
      if (!disposed) onStatus("ready")
    })
    map.on("error", () => {
      if (!disposed && !loaded) onStatus("error")
    })
    const remember = () => {
      const center = map.getCenter()
      camera.current = {
        longitude: center.lng,
        latitude: center.lat,
        zoom: map.getZoom() + 1,
      }
    }
    map.on("moveend", remember)
    const resize = new ResizeObserver(() => {
      map.setPadding(padding())
      map.resize()
    })
    resize.observe(container.current)
    return () => {
      disposed = true
      window.clearTimeout(timeout)
      resize.disconnect()
      remember()
      markers.current.forEach((marker) => marker.remove())
      markers.current = []
      traveler.current?.remove()
      traveler.current = null
      map.remove()
      instance.current = null
      actions.current = null
    }
  }, [])
  useEffect(() => {
    const map = instance.current
    if (!map) return
    markers.current.forEach((marker) => marker.remove())
    const visiblePlaces = new Set(props.visiblePlaceIndexes)
    const makeMarker = (
      place: Place,
      onClick: () => void,
      options: {
        color: string
        selected: boolean
        label?: string
        labelClass?: string
        offset?: [number, number]
      },
    ) => {
      const button = document.createElement("button")
      button.type = "button"
      button.className = "terrain-pin"
      button.innerHTML = placeIconHtml(place, options)
      button.title = place.name
      button.setAttribute("aria-label", `${mapText.explorePlace}${place.name}`)
      button.setAttribute("aria-pressed", String(options.selected))
      // หยุดไม่ให้คลิกส่งต่อไปถึงแผนที่ มิฉะนั้น closeOnClick จะปิด popup ทันที
      button.onclick = (event) => {
        event.stopPropagation()
        onClick()
      }
      const kind = pinKind(place)
      button.style.zIndex = String(
        (options.selected ? 8 : kind === "mondop" ? 6 : kind === "star" ? 4 : 2) +
          (place.text ? 1 : 0),
      )
      return new Marker({ element: button, offset: options.offset ?? [0, 0] })
        .setLngLat(longitudeFirst(place.coordinates))
        .addTo(map)
    }
    const offsets = stackOffsets([
      ...props.overlays.flatMap(({ route, visible }) =>
        visible.map((index) => ({
          key: `${route.id}:${index}`,
          place: route.places[index],
        })),
      ),
      ...props.routeMap.places.flatMap((place, index) =>
        visiblePlaces.has(index)
          ? [{ key: `${props.routeMap.id}:${index}`, place }]
          : [],
      ),
    ])
    markers.current = props.showPlaces
      ? [
          ...props.overlays.flatMap(({ route, visible }) =>
            visible.map((index) =>
              makeMarker(
                route.places[index],
                () => current.current.onSelectOverlay(route.id, index),
                {
                  color: route.color,
                  selected: false,
                  offset: offsets.get(`${route.id}:${index}`),
                },
              ),
            ),
          ),
          ...props.routeMap.places.flatMap((place, index) => {
            if (!visiblePlaces.has(index)) return []
            return [
              makeMarker(place, () => current.current.onSelect(index), {
                color: props.routeMap.color,
                selected: props.selected === index,
                offset: offsets.get(`${props.routeMap.id}:${index}`),
                label: place.name,
                labelClass:
                  props.passingStop === index
                    ? "simulation-stop-label"
                    : place.showLabel === false
                      ? "is-label-suppressed"
                      : "",
              }),
            ]
          }),
        ]
      : []
    const update = () => {
      if (map.getLayer("outbound")) applyRouteVisibility(map, current.current)
    }
    if (map.isStyleLoaded()) update()
    else map.once("load", update)
    return () => {
      map.off("load", update)
    }
  }, [
    props.selected,
    props.showPlaces,
    props.showRoutes,
    props.routeMap,
    props.passingStop,
    props.visiblePlaceIndexes,
    props.overlays,
    props.legs,
  ])
  useEffect(() => {
    const map = instance.current
    if (!map) return
    const update = () => {
      const frame = current.current.journeyFrame
      if (frame) {
        if (!traveler.current) {
          const element = document.createElement("div")
          element.className = "simulation-sticker"
          element.setAttribute("aria-label", sidebarText.timelineLabel)
          traveler.current = new Marker({ element })
            .setLngLat(longitudeFirst(frame.position))
            .addTo(map)
        }
        traveler.current.setLngLat(longitudeFirst(frame.position))
        traveler.current.getElement().textContent = travelModeLabel[frame.mode].icon
        traveler.current
          .getElement()
          .setAttribute(
            "aria-label",
            travelModeLabel[frame.mode].text,
          )
      } else {
        traveler.current?.remove()
        traveler.current = null
      }
      const data: GeoJSON.FeatureCollection = {
        type: "FeatureCollection",
        features: frame
          ? [
              {
                type: "Feature",
                properties: {},
                geometry: {
                  type: "LineString",
                  coordinates: frame.trail.map(longitudeFirst),
                },
              },
            ]
          : [],
      }
      const source = map.getSource(
        "simulation-trail",
      ) as GeoJSONSource | undefined
      if (source) source.setData(data)
      else {
        map.addSource("simulation-trail", { type: "geojson", data })
        map.addLayer({
          id: "simulation-trail",
          type: "line",
          source: "simulation-trail",
          paint: { "line-color": "#d5ac57", "line-width": 5 },
        })
      }
      map.setLayoutProperty(
        "simulation-trail",
        "visibility",
        current.current.showRoutes ? "visible" : "none",
      )
    }
    if (map.isStyleLoaded()) update()
    else map.once("load", update)
    return () => {
      map.off("load", update)
    }
  }, [props.journeyFrame, props.showRoutes])
  useEffect(() => {
    const map = instance.current
    if (!map) return
    const update = () => {
      const source = map.getSource("routes") as GeoJSONSource | undefined
      source?.setData(routeFeatures(props.routeMap, props.overlays))
    }
    if (map.isStyleLoaded()) update()
    else map.once("load", update)
    return () => {
      map.off("load", update)
    }
  }, [props.overlays, props.routeMap])
  useEffect(() => {
    const map = instance.current
    const index = props.popupIndex
    if (map && index !== null && props.showPlaces && props.externalPopup) {
      // โทรศัพท์: เลื่อนแผนที่ให้สถานที่อยู่เหนือแผ่นข้อมูลด้านล่าง (รอให้แผนที่ปรับขนาดเสร็จก่อน)
      const target = longitudeFirst(props.routeMap.places[index].coordinates)
      const timer = window.setTimeout(() => {
        map.resize()
        const element = map.getContainer()
        const point = map.project(target)
        const targetY = visibleMapCenterY(element)
        if (Math.abs(point.y - targetY) > 30 || point.x < 20 || point.x > element.clientWidth - 20)
          map.panBy([point.x - element.clientWidth / 2, point.y - targetY])
      }, 80)
      return () => window.clearTimeout(timer)
    }
    // โทรศัพท์: แสดงข้อมูลสถานที่เป็นแผ่นด้านล่างจอ (App) แทน popup บนแผนที่
    if (!map || index === null || !props.showPlaces || props.externalPopup) {
      return
    }
    const content = document.createElement("div")
    const popupRoot = createRoot(content)
    popupRoot.render(
      <MapPopupContent
        place={props.routeMap.places[index]}
        onClose={props.onPopupClose}
        onOpenPhraPhutthabat={
          pinKind(props.routeMap.places[index]) === "mondop"
            ? props.onOpenPhraPhutthabat
            : undefined
        }
        actions={props.popupActions}
      />,
    )
    content.style.width = `${Math.min(340, map.getContainer().clientWidth - 64)}px`
    content.style.setProperty(
      "--popup-max-height",
      `${Math.max(80, map.getContainer().clientHeight - POPUP_MARGIN.top - POPUP_MARGIN.bottom - 40)}px`,
    )
    const popup = new Popup({
      closeButton: false,
      closeOnClick: true,
      offset: 22,
      // แสดงเหนือหมุดเสมอ (เหมือนแผนที่ 2D) แล้วเลื่อนแผนที่ให้เห็นทั้งกล่อง
      anchor: "bottom",
      maxWidth: `${Math.min(350, map.getContainer().clientWidth - 36)}px`,
      className: "story-place-popup",
    })
      .setLngLat(longitudeFirst(props.routeMap.places[index].coordinates))
      .setDOMContent(content)
      .addTo(map)
    const resize = () => {
      content.style.width = `${Math.min(340, map.getContainer().clientWidth - 64)}px`
      popup.setMaxWidth(
        `${Math.min(350, map.getContainer().clientWidth - 36)}px`,
      )
      content.style.setProperty(
        "--popup-max-height",
        `${Math.max(80, map.getContainer().clientHeight - POPUP_MARGIN.top - POPUP_MARGIN.bottom - 40)}px`,
      )
      popup.setDOMContent(content)
    }
    popup.on("close", props.onPopupClose)
    const frame = requestAnimationFrame(resize)
    map.on("resize", resize)
    // เนื้อหา popup render แบบ async: เมื่อขนาดเปลี่ยนหรือกล้องหยุด ให้เลื่อนแผนที่จนเห็น popup ทั้งกล่อง
    const keepInView = () => {
      const element = popup.getElement()
      if (!element || map.isMoving()) return
      const box = element.getBoundingClientRect()
      const area = map.getContainer().getBoundingClientRect()
      const { top, bottom, side } = POPUP_MARGIN
      let dx = 0
      let dy = 0
      if (box.top < area.top + top) dy = box.top - area.top - top
      else if (box.bottom > area.bottom - bottom)
        dy = Math.min(box.bottom - area.bottom + bottom, box.top - area.top - top)
      if (box.left < area.left + side) dx = box.left - area.left - side
      else if (box.right > area.right - side)
        dx = box.right - area.right + side
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1)
        map.panBy([dx, dy], { duration: 300 })
    }
    const observer = new ResizeObserver(() => keepInView())
    observer.observe(content)
    const settle = () => {
      keepInView()
    }
    map.once("moveend", settle)
    return () => {
      observer.disconnect()
      map.off("moveend", settle)
      cancelAnimationFrame(frame)
      map.off("resize", resize)
      popup.off("close", props.onPopupClose)
      popup.remove()
      popupRoot.unmount()
    }
  }, [
    props.popupIndex,
    props.showPlaces,
    props.onPopupClose,
    props.onOpenPhraPhutthabat,
    props.popupActions,
    props.externalPopup,
    props.routeMap,
  ])
  useEffect(() => {
    const map = instance.current
    if (!map) return
    props.onStatus("loading")
    const update = () => {
      const satellite = current.current.basemap === "satellite"
      map.setLayoutProperty(
        "imagery",
        "visibility",
        satellite ? "visible" : "none",
      )
      map.setLayoutProperty(
        "topography",
        "visibility",
        satellite ? "none" : "visible",
      )

    }
    const ready = () => {
      window.clearTimeout(timeout)
      current.current.onStatus("ready")
    }
    const failed = () => {
      window.clearTimeout(timeout)
      current.current.onStatus("error")
    }
    const timeout = window.setTimeout(failed, 20000)
    map.once("idle", ready)
    map.on("error", failed)
    if (map.isStyleLoaded()) update()
    else map.once("load", update)
    return () => {
      window.clearTimeout(timeout)
      map.off("load", update)
      map.off("idle", ready)
      map.off("error", failed)
    }
  }, [props.basemap, props.onStatus])
  useEffect(() => {
    const map = instance.current
    if (!map) return
    const update = () => {
      if (map.getLayer("mondop"))
        map.setLayoutProperty(
          "mondop",
          "visibility",
          current.current.showMondop ? "visible" : "none",
        )
    }
    if (map.isStyleLoaded()) update()
    else map.once("load", update)
    return () => {
      map.off("load", update)
    }
  }, [props.showMondop])
  useEffect(() => {
    const map = instance.current
    if (!map) return
    const update = () => {
      for (const historicalMap of historicalMaps) {
        if (!map.getLayer(historicalMap.id)) continue
        map.setLayoutProperty(
          historicalMap.id,
          "visibility",
          current.current.visibleHistoricalMaps.includes(historicalMap.id)
            ? "visible"
            : "none",
        )
        map.setPaintProperty(
          historicalMap.id,
          "raster-opacity",
          current.current.historicalOpacity,
        )
      }
    }
    if (map.isStyleLoaded()) update()
    else map.once("load", update)
    return () => {
      map.off("load", update)
    }
  }, [props.visibleHistoricalMaps, props.historicalOpacity])
  return (
    <>
      <div
        ref={container}
        className="h-full w-full"
        role="region"
        aria-label="แผนที่ภูมิประเทศสามมิติของเส้นทางสู่พระพุทธบาท"
      />
    </>
  )
}
