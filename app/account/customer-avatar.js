import { UserRound } from "lucide-react";

export default function CustomerAvatar({ customer, className = "" }) {
  if (!customer.avatarVersion) {
    return <span className={`customer-avatar ${className}`} aria-hidden="true"><UserRound /></span>;
  }
  return (
    <img className={`customer-avatar ${className}`} alt={`${customer.name}’s profile photo`} width={256} height={256}
      src={`/admin/customer-avatar/${encodeURIComponent(customer.id)}?v=${encodeURIComponent(customer.avatarVersion)}`} />
  );
}
