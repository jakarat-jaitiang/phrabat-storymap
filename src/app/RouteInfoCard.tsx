import type { CSSProperties, ReactNode } from "react"
import { X } from "lucide-react"
import { RichText } from "./RichText"
import { routeInfoText, type RouteInfo } from "../customize/08-routes/route-info"

// เนื้อหา: บรรทัดว่าง = ย่อหน้าใหม่ · บรรทัดขึ้นต้นด้วย "- " = รายการ
function InfoBody({ text }: { text: string }) {
  const blocks = text.trim().split(/\n\s*\n/)
  return (
    <>
      {blocks.flatMap((block, blockIndex) => {
        const lines = block.split("\n").map((line) => line.trim()).filter(Boolean)
        const out: ReactNode[] = []
        let list: string[] = []
        const flush = () => {
          if (!list.length) return
          out.push(
            <ul key={`${blockIndex}-ul-${out.length}`}>
              {list.map((item, index) => (
                <li key={index}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>,
          )
          list = []
        }
        lines.forEach((line) => {
          if (line.startsWith("- ")) list.push(line.slice(2))
          else {
            flush()
            out.push(
              <p key={`${blockIndex}-p-${out.length}`}>
                <RichText text={line} />
              </p>,
            )
          }
        })
        flush()
        return out
      })}
    </>
  )
}

export default function RouteInfoCard(props: {
  info: RouteInfo
  title: string
  color: string
  onClose: () => void
}) {
  const { info } = props
  return (
    <section
      className="map-info-card"
      style={{ "--route-color": props.color } as CSSProperties}
      aria-labelledby="map-info-title"
    >
      <header className="map-info-head">
        <div>
          <h2 id="map-info-title">
            <RichText text={info.title ?? props.title} />
          </h2>
          {info.period && <p className="map-info-period">{info.period}</p>}
        </div>
        <button
          type="button"
          className="map-info-close"
          onClick={props.onClose}
          aria-label={routeInfoText.close}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className="map-info-body">
        <InfoBody text={info.body} />
        {info.funFact && (
          <aside className="map-info-fact">
            <strong>{routeInfoText.funFact}</strong>
            <InfoBody text={info.funFact} />
          </aside>
        )}
      </div>
    </section>
  )
}
