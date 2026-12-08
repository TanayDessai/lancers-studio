import Reveal from './Reveal.jsx';
import SoftwareModel from './SoftwareModel.jsx';
import styles from './Software.module.css';

export default function Software({ content }) {
  return (
    <section id="software" className={styles.section}>
      <div className={styles.inner}>
        <Reveal variant="rise" duration={1.2} className={styles.header}>
          <div className="eyebrow eyebrowOnDark">{content.eyebrow}</div>
          <h1 className={`h2Section ${styles.headline}`}>{content.headline}</h1>
          <p className={styles.body}>{content.body}</p>
        </Reveal>

        <Reveal variant="fade" duration={1.2} amount={0.15} className={styles.demo}>
          <SoftwareModel label={content.demoLabel} />
        </Reveal>

        <div className={styles.grid}>
          {content.offerings.map((item, i) => (
            <Reveal
              key={item.code}
              variant="fade"
              duration={1}
              amount={0.2}
              delay={Math.min(i, 5) * 0.05}
              className={styles.card}
            >
              <span className={styles.code}>{item.code}</span>
              <h3 className={styles.label}>{item.label}</h3>
              <p className={styles.text}>{item.body}</p>
              <ul className={styles.tags}>
                {item.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>

        <Reveal variant="rise" duration={1.2} className={styles.process}>
          <div className="eyebrow eyebrowOnDark">{content.processTitle}</div>
          <ol className={styles.steps}>
            {content.process.map((step) => (
              <li key={step.index} className={styles.step}>
                <span className={styles.code}>{step.index}</span>
                <span className={styles.stepLabel}>{step.label}</span>
                <span className={styles.stepText}>{step.body}</span>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal variant="rise" duration={1.2} className={styles.process}>
          <div className="eyebrow eyebrowOnDark">{content.audienceTitle}</div>
          <ul className={styles.audiences}>
            {content.audiences.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
