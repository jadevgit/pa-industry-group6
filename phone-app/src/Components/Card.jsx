// iOS "inset grouped" section: grey header text above a rounded white card
const Card = ({ title, children }) => (
  <section className="ios-section">
    {title && <h3 className="ios-section-header">{title}</h3>}
    <div className="card">{children}</div>
  </section>
);

export default Card;
