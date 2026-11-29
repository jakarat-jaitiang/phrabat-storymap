import { popupIcons } from "../customize/06-popup/icons"
import { RichText } from "./RichText"
import { placeImages } from "../customize/06-popup/images"
import { popupText } from "../customize/06-popup/text"
import type { Place } from "./App"
import { sensoryItems } from "./sensory"

// ที่ตั้ง: ข้ามส่วนที่ไม่ระบุ
const locationText = (place: Place) =>
  [
    [popupText.subdistrict, place.subdistrict],
    [popupText.district, place.district],
    [popupText.province, place.province],
  ]
    .filter(([, value]) => value && value !== "ไม่ระบุ")
    .map(([prefix, value]) => `${prefix}${value}`)
    .join(" · ") || popupText.locationUnknown

// หน้าต่างข้อมูลสถานที่ (ข้อความ/ไอคอน/รูป แก้ได้ใน src/customize/06-popup/)
// ปุ่มท้าย popup ระหว่างจำลองการเดินทาง (เช่น เดินทางต่อ, สำรวจรมณียสถาน)
export type PopupAction = {
  label: string
  onClick: () => void
  primary?: boolean
}

export default function MapPopupContent({
  place,
  onClose,
  onOpenPhraPhutthabat,
  actions,
}: {
  place: Place
  onClose: () => void
  // มีเฉพาะจุดวัดพระพุทธบาท (นอกบทพระพุทธบาท): ปุ่มไปบทพระพุทธบาท
  onOpenPhraPhutthabat?: () => void
  actions?: PopupAction[]
}) {
  const Close = popupIcons.close
  const LinkIcon = popupIcons.openPhraPhutthabat
  const Arrow = popupIcons.arrow
  const images =
    placeImages[place.commonName] ?? placeImages[place.literaryName] ?? []
  return (
    <section
      className="map-place-card"
      role="dialog"
      aria-label={popupText.dialogLabel(place.commonName)}
    >
      <header className="map-place-card-header">
        <div className="map-place-card-heading">
          <h2>{place.literaryName}</h2>
          {place.literature && (
            <p className="map-place-card-source">
              <span>{popupText.literature}</span>
              <strong>{place.literature}</strong>
            </p>
          )}
        </div>
        <button onClick={onClose} aria-label={popupText.close}>
          <Close size={20} />
        </button>
      </header>
      {images.length > 0 && (
        <div className="map-place-card-images">
          {images.map((image) => (
            <figure key={image.src} className="map-place-card-image">
              <img src={image.src} alt={image.alt} loading="lazy" />
              {image.caption && <figcaption>{image.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
      <div className="map-place-card-body">
        <dl className="map-place-card-attributes">
          <div>
            <dt>{popupText.literaryName}</dt>
            <dd>{place.literaryName}</dd>
          </div>
          <div>
            <dt>{popupText.commonName}</dt>
            <dd>{place.commonName}</dd>
          </div>
          <div>
            <dt>{popupText.location}</dt>
            <dd>{locationText(place)}</dd>
          </div>
        </dl>
        {place.text && (
          <div className="map-place-card-description">
            <h3>{popupText.description}</h3>
            <p className="map-place-card-story">
              <RichText text={place.text} />
            </p>
          </div>
        )}
        <div className="map-place-card-sensory" aria-label={popupText.sensory}>
          <h3>{popupText.sensory}</h3>
          <ul>
            {sensoryItems.map(({ type, label, description, Icon }) => {
              const isActive = place.sensory.includes(type)
              return (
                <li
                  key={type}
                  className={isActive ? "is-active" : undefined}
                  aria-label={`${label} · ${description} ${
                    isActive ? popupText.sensoryShown : popupText.sensoryHidden
                  }`}
                  title={`${label} · ${description}`}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                </li>
              )
            })}
          </ul>
        </div>
        {/* ปุ่มไปบทพระพุทธบาท: อยู่ล่างสุดของ popup */}
        {onOpenPhraPhutthabat && (
          <button
            type="button"
            className="map-place-card-link"
            onClick={onOpenPhraPhutthabat}
          >
            <LinkIcon size={17} aria-hidden="true" />
            <span>{popupText.openPhraPhutthabat}</span>
            <Arrow size={16} aria-hidden="true" />
          </button>
        )}
        {actions && actions.length > 0 && (
          <div className="map-place-card-actions">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                className={action.primary ? "is-primary" : undefined}
                onClick={action.onClick}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
