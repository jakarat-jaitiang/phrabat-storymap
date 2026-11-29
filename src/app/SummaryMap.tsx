import L from "leaflet"
import { useEffect, useRef } from "react"
import { createRoot } from "react-dom/client"
import { summaryStyle } from "../customize/09-summary/style"
import { summaryText } from "../customize/09-summary/text"
import type { MapActions, MapStatus } from "./App"
import { getBasemap, type Basemap } from "./basemaps"
import { lineOfEdge, summaryEdges, summaryLines, type SummaryLine } from "./summaryEdges"

const eraColor = (eraIndex: number) => summaryStyle.eraColors[eraIndex]
const bookCount = (line: SummaryLine) =>
  new Set(line.eras.flatMap((edge) => edge.groups.map((group) => group.literature))).size

const kindColor = (kind: string) => summaryStyle.kindColors[kind]

// รายละเอียดเส้นทางใน popup: แยกตามยุคสมัย แล้วจัดกลุ่มตามวรรณกรรม
function SummaryPopup({ line, onClose }: { line: SummaryLine; onClose: () => void }) {
  const T = summaryText.popup
  return (
    <section className="map-place-card summary-card" role="dialog" aria-label={line.name}>
      <div className="summary-card-bar" aria-hidden="true">
        <span style={{ background: kindColor(line.kind) }} />
      </div>
      <header className="map-place-card-header">
        <div className="map-place-card-heading">
          <p className="summary-card-mode" style={{ color: kindColor(line.kind) }}>
            {summaryText.kinds[line.kind]} · {summaryText.literatureCount(bookCount(line))}
          </p>
          <h2>{line.name}</h2>
        </div>
        <button onClick={onClose} aria-label={T.close}>
          ✕
        </button>
      </header>
      <div className="summary-card-body">
        {line.eras.map((edge) => (
          <div key={edge.id} className="summary-card-era">
            <p className="summary-card-kind" style={{ color: eraColor(edge.eraIndex) }}>
              <span style={{ background: eraColor(edge.eraIndex) }} aria-hidden="true" />
              {summaryText.eraShort[edge.eraIndex]}
            </p>
            {edge.groups.map((group) => (
              <article key={group.literature} className="summary-book">
                <h3>
                  <span
                    className="summary-book-swatch"
                    style={{ background: group.color }}
                    aria-hidden="true"
                  />
                  {group.literature}
                </h3>
                {/* ผู้เดินทาง · ช่วงเวลา (ซ้ำกันทุกแถวของเรื่องเดียวกัน แสดงครั้งเดียว) */}
                <p className="summary-book-meta">
                  {[group.rows[0].traveler, group.rows[0].period].filter(Boolean).join(" · ")}
                </p>
                {group.rows.map((row) => (
                  <div key={row.row} className="summary-book-leg">
                    <p className="summary-book-mode">{row.mode}</p>
                    {row.details && <p className="summary-book-details">{row.details}</p>}
                  </div>
                ))}
              </article>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

// แผนที่บทสรุป: เส้นทางร่วม (หลายเรื่องที่ใช้เส้นเดียวกันรวมเป็นเส้นเดียว) คลิกเส้นเพื่อดูรายละเอียด
export default function SummaryMap(props: {
  basemap: Basemap
  selectedEdgeId: string | null
  onSelectEdge: (id: string | null) => void
  actions: React.RefObject<MapActions | null>
  onStatus: (status: MapStatus) => void
}) {
  const element = useRef<HTMLDivElement>(null)
  const instance = useRef<L.Map | null>(null)
  const current = useRef(props)
  current.current = props
  const popupRef = useRef<{ popup: L.Popup; root: ReturnType<typeof createRoot> } | null>(null)
  const closeRef = useRef<() => void>(() => {})
  const linesRef = useRef(
    new Map<string, { lines: L.Polyline[]; casing: L.Polyline; inner?: L.Polyline; hit: L.Polyline }>(),
  )

  useEffect(() => {
    if (!element.current) return
    const map = L.map(element.current, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 5,
      maxZoom: 18,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
    })
    instance.current = map
    map.attributionControl.setPrefix(
      '<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>',
    )
    const source = getBasemap(current.current.basemap)
    L.tileLayer(source.tiles, { attribution: source.attribution, maxZoom: 18 })
      .on("load", () => current.current.onStatus("ready"))
      .on("tileerror", () => current.current.onStatus("ready"))
      .addTo(map)

    const allBounds = L.latLngBounds(summaryLines.flatMap((route) => route.path))
    const fit = (bounds: L.LatLngBounds) =>
      map.fitBounds(bounds, {
        paddingTopLeft: [40, 80],
        paddingBottomRight: [80, 70],
        maxZoom: 12,
      })
    fit(allBounds)

    // 1 เส้นทาง = 1 เส้น: สัญลักษณ์ตามรูปแบบการเดินทาง (สี + ลายเส้น)
    const width = summaryStyle.width
    for (const route of summaryLines) {
      const path = route.path
      const casing = L.polyline(path, {
        color: "#ffffff",
        weight: width + 3,
        opacity: 0.85,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
      }).addTo(map)
      const dash = summaryStyle.kindDash[route.kind] || undefined
      const lines = [
        L.polyline(path, {
          color: kindColor(route.kind),
          weight: route.kind === "walk" ? width + 1 : width,
          lineCap: route.kind === "walk" || !dash ? "round" : "butt",
          lineJoin: "round",
          dashArray: dash,
          interactive: false,
        }).addTo(map),
      ]
      // ทางรถไฟ: ขีดขาวสลับด้านใน / ถนน: เส้นขาวบางกลางเส้น
      const inner =
        route.kind === "rail" || route.kind === "road"
          ? L.polyline(path, {
              color: "#ffffff",
              weight: route.kind === "rail" ? width - 2.5 : 1.2,
              dashArray: route.kind === "rail" ? "6 6" : undefined,
              interactive: false,
            }).addTo(map)
          : undefined
      // เส้นโปร่งใสหนา ๆ สำหรับคลิกง่าย (โดยเฉพาะบนมือถือ)
      const hit = L.polyline(path, {
        color: "#000",
        opacity: 0,
        weight: Math.max(16, width + 10),
        interactive: true,
      }).addTo(map)
      if (window.matchMedia("(hover: hover)").matches)
        hit.bindTooltip(
          `${route.name} · ${summaryText.kinds[route.kind]}`,
          { sticky: true },
        )
      hit.on("click", (event) => {
        L.DomEvent.stopPropagation(event)
        current.current.onSelectEdge(route.eras[0].id)
        openPopup(route, event.latlng)
      })
      linesRef.current.set(route.id, { lines, casing, inner, hit })
    }
    map.on("click", () => current.current.onSelectEdge(null))

    const closePopup = () => {
      if (!popupRef.current) return
      const { popup, root } = popupRef.current
      popupRef.current = null
      map.closePopup(popup)
      setTimeout(() => root.unmount())
    }
    closeRef.current = closePopup
    const openPopup = (route: SummaryLine, position: L.LatLng) => {
      closePopup()
      const content = document.createElement("div")
      content.style.setProperty(
        "--popup-max-height",
        `${Math.max(140, map.getSize().y - 130)}px`,
      )
      const root = createRoot(content)
      root.render(
        <SummaryPopup line={route} onClose={() => current.current.onSelectEdge(null)} />,
      )
      const popup = L.popup({
        className: "story-place-popup",
        closeButton: false,
        maxWidth: Math.min(400, map.getSize().x - 40),
        autoPanPaddingTopLeft: [20, 80],
        autoPanPaddingBottomRight: [70, 40],
      })
        .setLatLng(position)
        .setContent(content)
        .openOn(map)
      popup.on("remove", () => {
        if (popupRef.current?.popup === popup) current.current.onSelectEdge(null)
      })
      popupRef.current = { popup, root }
      // เนื้อหา render แบบ async: อัปเดตตำแหน่งเมื่อขนาดเปลี่ยน
      new ResizeObserver(() => popup.update()).observe(content)
    }
    const midpoint = (route: SummaryLine) =>
      L.latLng(route.path[Math.floor(route.path.length / 2)])

    props.actions.current = {
      zoomIn: () => map.zoomIn(),
      zoomOut: () => map.zoomOut(),
      reset: () => {
        current.current.onSelectEdge(null)
        fit(allBounds)
      },
      // focus(index) = ซูมไปยังเส้นทางร่วมลำดับที่ index ใน summaryEdges แล้วเปิดรายละเอียด
      focus: (index) => {
        const route = lineOfEdge(summaryEdges[index]?.id ?? null)
        if (!route) return
        fit(L.latLngBounds(route.path))
        map.once("moveend", () => openPopup(route, midpoint(route)))
      },
      focusCoordinate: (position, zoom) => map.setView(position, zoom),
      route: () => fit(allBounds),
      follow: () => {},
      rotate: () => {},
      north: () => {},
    }
    return () => {
      closePopup()
      if (props.actions.current) props.actions.current = null
      map.remove()
      instance.current = null
      linesRef.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.basemap])

  // ไฮไลต์เส้นที่เลือก (ขอบสีทอง) และทำให้เส้นอื่นจางลง
  useEffect(() => {
    const selectedLine = lineOfEdge(props.selectedEdgeId)
    for (const route of summaryLines) {
      const parts = linesRef.current.get(route.id)
      if (!parts) continue
      const selected = route.id === selectedLine?.id
      const dim = selectedLine !== undefined && !selected
      const width = summaryStyle.width
      for (const line of parts.lines) line.setStyle({ opacity: dim ? summaryStyle.dimOpacity : 1 })
      parts.inner?.setStyle({ opacity: dim ? summaryStyle.dimOpacity : 1 })
      parts.casing.setStyle({
        color: selected ? summaryStyle.selectedColor : "#ffffff",
        weight: width + (selected ? 7 : 3),
        opacity: dim ? 0.3 : selected ? 1 : 0.85,
      })
      if (selected) {
        parts.casing.bringToFront()
        for (const line of parts.lines) line.bringToFront()
        parts.inner?.bringToFront()
        parts.hit.bringToFront()
      }
    }
    if (props.selectedEdgeId === null) closeRef.current()
  }, [props.selectedEdgeId])

  return (
    <div
      ref={element}
      className="isolate h-full w-full"
      role="application"
      aria-label={summaryText.heading}
    />
  )
}
