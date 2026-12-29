import './InfoPage.css';

/** A plain page of text: Help, Privacy and Terms. */
export default function InfoPage({ title, intro, updated, children }) {
  return (
    <section className="section">
      <article className="container info-page">
        <h1 className="section-title">{title}</h1>
        <p className="info-page__intro">{intro}</p>
        {updated ? <p className="info-page__updated">Last updated {updated}</p> : null}
        {children}
      </article>
    </section>
  );
}
