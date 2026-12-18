import { ImageIcon, Star } from "lucide-react";

export function Photo({ name, src, alt, className = "", priority = false, width, height }) {
  const url = src || (name && `/images/enhanced/${name}.webp`);
  if (!url) return <span className={`photo-placeholder ${className}`} aria-hidden="true"><ImageIcon /></span>;
  return <img className={className} src={url} alt={alt} width={width} height={height} loading={priority ? "eager" : "lazy"} />;
}

export function IconButton({ icon: Icon, label, onClick, pressed, disabled, children }) {
  return (
    <button type="button" className="icon-button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick} disabled={disabled}>
      <Icon aria-hidden="true" />{children}
    </button>
  );
}

export function Rating({ value, full = false }) {
  return (
    <span className="rating inline-flex items-center" aria-label={`${value} out of 5 stars`}>
      <span className="stars inline-flex">{Array.from({ length: full ? 5 : 1 }, (_, i) => <Star key={i} aria-hidden="true" />)}</span> {value}
    </span>
  );
}
