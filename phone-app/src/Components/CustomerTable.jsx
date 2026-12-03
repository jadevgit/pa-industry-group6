// Shows customers as an iOS Contacts-style list
const CustomerTable = ({ customers, onDelete }) => {
  return (
    <section className="ios-section">
      <h2>Customers</h2>
      <p className="ios-footnote">
        All customers saved in the backend, including the ones you've added.
      </p>
      <ul className="ios-list">
        {customers.map((customer) => {
          const id = customer._id || customer.id;
          const initials =
            (customer.firstName?.[0] || "") + (customer.lastName?.[0] || "");
          return (
            <li className="ios-list-row" key={id}>
              <div className="ios-avatar">{initials.toUpperCase()}</div>
              <div className="ios-list-text">
                <div className="ios-list-title">
                  {customer.firstName} {customer.lastName}
                </div>
                <div className="ios-list-subtitle">
                  {customer.email} · {customer.phone}
                </div>
                <div className="ios-list-subtitle">
                  {customer.address} · {customer.dateOfBirth}
                </div>
              </div>
              <button
                onClick={() => onDelete(id)}
                className="delete-btn"
                aria-label={`Delete customer ${customer.firstName} ${customer.lastName}`}
              >
                Delete
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default CustomerTable;
