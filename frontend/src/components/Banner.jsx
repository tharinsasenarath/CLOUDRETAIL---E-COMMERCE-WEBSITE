export default function Banner({ type = "info", message, onClose }) {
  if (!message) return null;

  return (
    <div className={`banner banner-${type}`}>
      <div>{message}</div>
      <button className="banner-close" onClick={onClose}>✕</button>
    </div>
  );
}
