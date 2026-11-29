import edgesCsv from "../customize/09-summary/edges.csv?raw"
import { summaryText } from "../customize/09-summary/text"
import {
  pilgrimageMapEras,
  summaryCorridors,
  summaryRowRoute,
  type SummaryCorridor,
} from "./pilgrimageMaps"

// แถวข้อมูลใน edges.csv (คอลัมน์ตามลำดับ: ยุคสมัย, ชื่อวรรณกรรม, ผู้เดินทาง/ผู้เขียน,
// ช่วงเวลาที่เดินทาง, รูปแบบการเดินทาง, รายละเอียด)
export type SummaryRow = {
  row: number
  era: string
  literature: string
  traveler: string
  period: string
  mode: string
  details: string
}

// อ่าน CSV (รองรับข้อความในเครื่องหมายคำพูดที่มี , หรือ "" อยู่ข้างใน)
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  const source = text.replace(/^﻿/, "")
  for (let index = 0; index < source.length; index++) {
    const char = source[index]
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        cell += '"'
        index++
      } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ",") {
      row.push(cell)
      cell = ""
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") index++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else cell += char
  }
  if (cell || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((item) => item.some((value) => value.trim()))
}

const clean = (value: string | undefined) => {
  const text = (value ?? "").trim()
  return text === "-" ? "" : text
}

export const summaryRows: SummaryRow[] = parseCsv(edgesCsv)
  .slice(1)
  .map((cells, index) => ({
    row: index + 1,
    era: clean(cells[0]),
    literature: clean(cells[1]),
    traveler: clean(cells[2]),
    period: clean(cells[3]),
    mode: clean(cells[4]),
    details: clean(cells[5]),
  }))

export type SummaryGroup = {
  literature: string
  color: string
  rows: SummaryRow[]
}
export type SummaryEdge = SummaryCorridor & {
  corridorId: string
  name: string
  // ยุคสมัย (0 = อยุธยา, 1 = รัตนโกสินทร์ก่อนรถไฟ, 2 = หลังรถไฟ)
  eraIndex: number
  era: string
  entries: SummaryRow[]
  // แถวที่ผ่านเส้นนี้ จัดกลุ่มตามชื่อวรรณกรรม
  groups: SummaryGroup[]
}

const groupRows = (rows: SummaryRow[]): SummaryGroup[] => {
  const groups = new Map<string, SummaryGroup>()
  for (const row of rows) {
    const group = groups.get(row.literature) ?? {
      literature: row.literature,
      color: summaryRowRoute(row.row).color,
      rows: [],
    }
    group.rows.push(row)
    groups.set(row.literature, group)
  }
  return [...groups.values()]
}

const eraOfRow = (row: number) =>
  (pilgrimageMapEras as readonly string[]).indexOf(summaryRowRoute(row).era)

// เส้นทางร่วมแยกตาม 3 ยุคสมัย: ในยุคเดียวกัน หลายเรื่องที่ใช้เส้นเดียวกันรวมเป็นเส้นเดียว
export const summaryEdges: SummaryEdge[] = summaryCorridors.flatMap((corridor) => {
  const eras = [...new Set(corridor.rows.map(eraOfRow))].sort()
  return eras.map((eraIndex) => {
    const entries = corridor.rows
      .filter((row) => eraOfRow(row) === eraIndex)
      .flatMap((row) => summaryRows.filter((item) => item.row === row))
    return {
      ...corridor,
      id: `${corridor.id}--${eraIndex}`,
      corridorId: corridor.id,
      name: summaryText.corridors[corridor.id] ?? corridor.id,
      eraIndex,
      era: pilgrimageMapEras[eraIndex],
      entries,
      groups: groupRows(entries),
    }
  })
}).filter((edge) => edge.entries.length > 0)

// เส้นบนแผนที่: 1 เส้นทางร่วม = 1 เส้น (รวมทุกยุคที่ใช้เส้นนี้)
export type SummaryLine = SummaryCorridor & { name: string; eras: SummaryEdge[] }
export const summaryLines: SummaryLine[] = summaryCorridors
  .map((corridor) => ({
    ...corridor,
    name: summaryText.corridors[corridor.id] ?? corridor.id,
    eras: summaryEdges.filter((edge) => edge.corridorId === corridor.id),
  }))
  .filter((line) => line.eras.length > 0)
export const lineOfEdge = (edgeId: string | null) =>
  summaryLines.find((line) => line.eras.some((edge) => edge.id === edgeId))
