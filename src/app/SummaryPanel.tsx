import { summaryStyle } from "../customize/09-summary/style"
import { RichText } from "./RichText"
import { summaryText } from "../customize/09-summary/text"
import type { SummaryKind } from "./pilgrimageMaps"
import { lineOfEdge, summaryEdges } from "./summaryEdges"

const kindOrder: SummaryKind[] = ["river", "land", "walk", "rail", "road"]

// ตัวอย่างลายเส้นตามรูปแบบการเดินทาง (สีตามยุค หรือสีเทาในคำอธิบายสัญลักษณ์)
function KindLine({ kind, color }: { kind: SummaryKind; color: string }) {
  return (
    <span
      className={`summary-kind-line is-${kind}`}
      style={{ color }}
      aria-hidden="true"
    />
  )
}

// แผงด้านซ้ายของบทสรุป: ข้อความบทสรุป + รายการเส้นทาง แยกตาม 3 ยุคสมัย แล้วตามรูปแบบการเดินทาง
export default function SummaryPanel(props: {
  selectedEdgeId: string | null
  onSelectEdge: (id: string) => void
}) {
  // เส้นบนแผนที่รวมทุกยุคไว้เส้นเดียว: ไฮไลต์ทุกรายการของเส้นที่เลือก
  const selectedCorridor = lineOfEdge(props.selectedEdgeId)?.id
  return (
    <section className="summary-panel" aria-label={summaryText.heading}>
      <h2 className="summary-heading">{summaryText.heading}</h2>
      <div className="summary-body">
        {summaryText.paragraphs.map((paragraph) => (
          <p key={paragraph}>
            <RichText text={paragraph} />
          </p>
        ))}
      </div>
      <h3 className="summary-edges-heading">{summaryText.edgesHeading}</h3>
      <p className="summary-hint">{summaryText.edgesHint}</p>
      {summaryText.eraShort.map((eraName, eraIndex) => {
        const eraEdges = summaryEdges.filter(
          (edge) => edge.eraIndex === eraIndex,
        )
        if (!eraEdges.length) return null
        const color = summaryStyle.eraColors[eraIndex]
        return (
          <div
            key={eraName}
            className="summary-era"
            style={{ borderColor: color }}
          >
            <h4 className="summary-era-name" style={{ color }}>
              <span
                className="summary-era-swatch"
                style={{ background: color }}
                aria-hidden="true"
              />
              {eraName}
            </h4>
            {kindOrder.map((kind) => {
              const edges = eraEdges.filter((edge) => edge.kind === kind)
              if (!edges.length) return null
              return (
                <div key={kind} className="summary-kind">
                  <span className="summary-kind-name">
                    <KindLine
                      kind={kind}
                      color={summaryStyle.kindColors[kind]}
                    />
                    {summaryText.kinds[kind]}
                  </span>
                  <ul>
                    {edges.map((edge) => {
                      const selected = edge.corridorId === selectedCorridor
                      return (
                        <li key={edge.id}>
                          <button
                            type="button"
                            className={
                              selected
                                ? "summary-edge is-selected"
                                : "summary-edge"
                            }
                            aria-pressed={selected}
                            onClick={() => props.onSelectEdge(edge.id)}
                          >
                            <span className="summary-edge-name">
                              {edge.name}
                            </span>
                            <span className="summary-edge-meta">
                              <span
                                className="summary-edge-dots"
                                aria-hidden="true"
                              >
                                {edge.groups.map((group) => (
                                  <span
                                    key={group.literature}
                                    style={{ background: group.color }}
                                  />
                                ))}
                              </span>
                              {summaryText.literatureCount(edge.groups.length)}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })}
          </div>
        )
      })}
    </section>
  )
}

// คำอธิบายสัญลักษณ์บนแผนที่บทสรุป: แสดงเฉพาะรูปแบบการเดินทาง
export function SummaryLegend() {
  const kinds = kindOrder.filter((kind) =>
    summaryEdges.some((edge) => edge.kind === kind),
  )
  return (
    <div className="summary-legend" aria-label={summaryText.legendKind}>
      <div className="summary-legend-row">
        <strong>{summaryText.legendKind}</strong>
        {kinds.map((kind) => (
          <span key={kind}>
            <KindLine kind={kind} color={summaryStyle.kindColors[kind]} />
            {summaryText.kinds[kind]}
          </span>
        ))}
      </div>
    </div>
  )
}
