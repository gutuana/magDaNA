function Section({ step, title, description, children }) {
  return (
    <section className="section">
      <div className="section-header">
        <span className="step">{step}</span>
        <div>
          <h2>{title}</h2>
          <p className="section-description">{description}</p>
        </div>
      </div>
      <div className="section-body">{children}</div>
    </section>
  )
}

export default Section
