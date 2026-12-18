import { orderStatuses } from "../order-status";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "Asia/Dhaka" });

export function orderDate(value) {
  return dateFormat.format(new Date(value));
}

export function OrderBadge({ status }) {
  return <span className={`customer-order-badge customer-order-${status}`}>{orderStatuses[status] || "Pending"}</span>;
}
