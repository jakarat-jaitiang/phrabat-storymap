import { introIcons } from "../customize/03-intro/icons"
import { RichText } from "./RichText"
import { introCover, introGallery } from "../customize/03-intro/images"
import { homeText, introContent } from "../customize/03-intro/text"
import { summaryStyle } from "../customize/09-summary/style"
import { travelModeLabel } from "./journey"
import { pilgrimageMapEras } from "./pilgrimageMaps"
import { quests } from "./quests"

// หน้าหลัก: เลือกเส้นทางการเดินทาง (แบบเกมสวมบทบาท) + บทนำ + ทางไปบทอื่น
// ข้อความแก้ได้ใน src/customize/03-intro/text.ts (homeText, introContent)
// คำโปรยของแต่ละเส้นทางแก้ได้ใน src/customize/08-routes/routes.ts (teaser)
export default function HomePage(props: {
  onStartQuest: (routeId: string) => void
  onChooseChapter: (chapter: number) => void
}) {
  const Arrow = introIcons.arrow
  const eras = pilgrimageMapEras
    .map((era, index) => ({
      era,
      index,
      quests: quests.filter((quest) => quest.eraIndex === index),
    }))
    .filter((item) => item.quests.length > 0)
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    })

  return (
    <article className="story-intro home" aria-labelledby="home-title">
      <section className={introCover ? "home-hero has-cover" : "home-hero"}>
        <div className="home-hero-text">
          <p className="home-kicker">{homeText.kicker}</p>
          <h1 id="home-title" className="home-title">
            {introContent.title}
          </h1>
          <p className="home-subtitle">
            <RichText text={introContent.subtitle} />
          </p>
          <div className="home-actions">
            <button
              type="button"
              className="home-start"
              onClick={() => scrollTo("home-quests")}
            >
              {homeText.start}
            </button>
          </div>
        </div>
        {introCover && (
          <figure className="home-cover">
            <img src={introCover.src} alt={introCover.alt} />
            {introCover.caption && (
              <figcaption>{introCover.caption}</figcaption>
            )}
          </figure>
        )}
      </section>

      <section
        id="home-intro"
        className="home-intro"
        aria-labelledby="home-intro-title"
      >
        <h2 id="home-intro-title">{introContent.kicker}</h2>
        <div className="story-intro-body">
          {introContent.paragraphs.map((paragraph) => (
            <p key={paragraph}>
              <RichText text={paragraph} />
            </p>
          ))}
        </div>
        {introGallery.length > 0 && (
          <div className="story-intro-gallery">
            {introGallery.map((image) => (
              <figure key={image.src} className="story-intro-figure">
                <img src={image.src} alt={image.alt} loading="lazy" />
                {image.caption && <figcaption>{image.caption}</figcaption>}
              </figure>
            ))}
          </div>
        )}
      </section>

      <section
        id="home-quests"
        className="home-quests"
        aria-labelledby="home-quests-title"
      >
        <div className="home-section-head">
          <h2 id="home-quests-title">{homeText.questsHeading}</h2>
          <p>
            <RichText text={homeText.questsHint} />
          </p>
        </div>
        <ol className="home-eras">
          {eras.map(({ era, index, quests: eraQuests }) => (
            <li
              key={era}
              className="home-era"
              style={
                {
                  "--era": summaryStyle.eraColors[index],
                } as React.CSSProperties
              }
            >
              <div className="home-era-head">
                <span className="home-era-badge">
                  {homeText.eraLabel(index + 1)}
                </span>
                <h3>
                  <RichText text={era} />
                </h3>
              </div>
              <ul className="home-quest-list">
                {eraQuests.map((quest) => {
                  return (
                    <li key={quest.route.id}>
                      <button
                        type="button"
                        className="quest"
                        style={
                          {
                            "--route": quest.route.color,
                          } as React.CSSProperties
                        }
                        onClick={() => props.onStartQuest(quest.route.id)}
                      >
                        <span className="quest-number" aria-hidden="true">
                          {quest.number}
                        </span>
                        <span className="quest-main">
                          <span className="quest-title">
                            <RichText text={quest.route.name} />
                          </span>
                          {quest.teaser && (
                            <span className="quest-teaser">
                              <RichText text={quest.teaser} />
                            </span>
                          )}
                          <span className="quest-facts">
                            <span
                              className="quest-modes"
                              aria-label={quest.modes
                                .map((mode) => travelModeLabel[mode].text)
                                .join(" แล้ว ")}
                            >
                              {quest.modes.map((mode, position) => (
                                <span
                                  key={`${mode}-${position}`}
                                  title={travelModeLabel[mode].text}
                                >
                                  {travelModeLabel[mode].icon}
                                </span>
                              ))}
                            </span>
                            <span>{homeText.stops(quest.stops)}</span>
                          </span>
                        </span>
                        <span className="quest-go">
                          <span className="quest-go-label">
                            {homeText.go}
                            <Arrow size={16} aria-hidden="true" />
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section className="home-more" aria-labelledby="home-more-title">
        <h2 id="home-more-title">{homeText.moreHeading}</h2>
        <div className="story-intro-chapters">
          {introContent.chapters.map((item) => {
            const Icon = introIcons.chapters[item.chapter]
            return (
              <button
                key={item.chapter}
                type="button"
                className="story-intro-chapter"
                onClick={() => props.onChooseChapter(item.chapter)}
              >
                {Icon && <Icon size={20} aria-hidden="true" />}
                <span className="story-intro-chapter-name">{item.name}</span>
                <span className="story-intro-chapter-text">
                  <RichText text={item.text} />
                </span>
                <span className="story-intro-chapter-go">
                  {introContent.openChapter}{" "}
                  <Arrow size={14} aria-hidden="true" />
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </article>
  )
}
