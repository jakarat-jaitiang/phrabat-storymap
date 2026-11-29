import { mapText } from "../customize/05-map/text"

// ชื่อทิศ 8 ทิศ ตามมุมที่หันหน้า (องศาตามเข็มนาฬิกาจากทิศเหนือ)
function directionName(bearing: number) {
  const index = Math.round((((bearing % 360) + 360) % 360) / 45) % 8
  return mapText.compass.directions[index]
}

// เข็มทิศ: วงทิศหมุนตามมุมกล้อง ลูกศรด้านบนคือทิศที่กำลังหันหน้าไป (ชื่อทิศอยู่ในคำอธิบายเมื่อชี้เมาส์/โปรแกรมอ่านหน้าจอ)
// คลิกเพื่อหันกลับทิศเหนือ (เฉพาะ 3D)
export default function MapCompass(props: {
  bearing: number
  canRotate: boolean
  onReset: () => void
}) {
  const heading = Math.round((((props.bearing % 360) + 360) % 360)) % 360
  const facing = directionName(props.bearing)
  const label = `${mapText.compass.facing} ${facing} · ${heading}°`
  return (
    <div className="map-compass">
      <button
        type="button"
        className="map-compass-dial"
        onClick={props.onReset}
        disabled={!props.canRotate || heading === 0}
        aria-label={
          props.canRotate && heading !== 0
            ? `${label} · ${mapText.compass.resetNorth}`
            : label
        }
        title={props.canRotate ? `${label} · ${mapText.compass.resetNorth}` : label}
      >
        <svg viewBox="0 0 64 64" aria-hidden="true">
          {/* ลูกศรคงที่ด้านบน = ทิศที่หันหน้า */}
          <path className="map-compass-facing" d="M32 1.5 37 9H27z" />
          <g style={{ transform: `rotate(${-props.bearing}deg)`, transformOrigin: "32px 32px" }}>
            <circle cx="32" cy="32" r="24" className="map-compass-ring" />
            {Array.from({ length: 24 }, (_, index) => (
              <line
                key={index}
                x1="32"
                y1={index % 6 === 0 ? 9.5 : 10.5}
                x2="32"
                y2={index % 6 === 0 ? 14 : 12.5}
                className="map-compass-tick"
                transform={`rotate(${index * 15} 32 32)`}
              />
            ))}
            <path className="map-compass-needle-north" d="M32 15 36 32H28z" />
            <path className="map-compass-needle-south" d="M32 49 36 32H28z" />
            <circle cx="32" cy="32" r="2.6" className="map-compass-pin" />
            {(["N", "E", "S", "W"] as const).map((letter, index) => (
              <text
                key={letter}
                x="32"
                y="22.5"
                className={letter === "N" ? "map-compass-letter is-north" : "map-compass-letter"}
                transform={`rotate(${index * 90} 32 32)`}
                textAnchor="middle"
              >
                {letter}
              </text>
            ))}
          </g>
        </svg>
      </button>
    </div>
  )
}
