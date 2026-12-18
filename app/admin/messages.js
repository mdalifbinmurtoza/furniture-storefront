import { Mail } from "lucide-react";
import { contactTopics } from "../contact/topics";

const formatDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

export default function Messages({ messages }) {
  return (
    <section className="admin-card admin-messages">
      <div className="admin-section-heading"><h2>Contact Messages</h2><span>{messages.length} received</span></div>
      {messages.map(({ id, name, email, topic, order_reference, message, created_at }) => (
        <details className="admin-message" key={id}>
          <summary><span><strong>{contactTopics[topic] || topic}</strong><small>{name}</small></span><time dateTime={created_at}>{formatDate.format(new Date(created_at))}</time></summary>
          <div className="admin-message-body">
            <p><strong>Email</strong> <a href={`mailto:${encodeURIComponent(email)}`}>{email}</a></p>
            {order_reference && <p><strong>Order reference</strong> {order_reference}</p>}
            <p className="admin-message-text">{message}</p>
            <a className="admin-button admin-primary" href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Re: ${contactTopics[topic] || topic} | Furniture.`)}`}><Mail aria-hidden="true" /> Reply by email</a>
          </div>
        </details>
      ))}
      {!messages.length && <p className="admin-message-empty">No contact messages yet.</p>}
    </section>
  );
}
