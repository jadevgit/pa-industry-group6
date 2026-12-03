// iOS-style banner. type can be "info", "success", "warning" or "error"
const Alert = ({ type = "info", message }) => (
  <div className={`alert ${type}`} role="status">
    {message}
  </div>
);

export default Alert;
