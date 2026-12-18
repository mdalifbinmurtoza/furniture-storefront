import { contactTopics } from "../contact/topics";
import ContactReplyForm from "./contact-reply-form";

const formatDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

const notificationLabels = { pending: "Gmail notification pending", sent: "Gmail notification sent", failed: "Gmail notification could not be confirmed" };
const replyStatus = { sent: "Sent", failed: "Unconfirmed", sending: "Sending / unconfirmed" };

export default function Messages({ messages }) {
  return (
    <section className="admin-card admin-messages">
      <div className="admin-section-heading"><h2>Contact Messages</h2><span>{messages.length} received</span></div>
      {messages.map(({ id, name, email, topic, order_reference, message, created_at, notification_state, replies }) => (
        <details className="admin-message" key={id} id={`message-${id}`}>
          <summary><span><strong>{contactTopics[topic] || topic}</strong><small>{name}</small></span><span className="admin-message-meta">{replies.some((reply) => reply.state === "sent") && <small className="admin-reply-label">Replied</small>}<time dateTime={created_at}>{formatDate.format(new Date(created_at))}</time></span></summary>
          <div className="admin-message-body">
            <p><strong>Email</strong> <a href={`mailto:${encodeURIComponent(email)}`}>{email}</a></p>
            {order_reference && <p><strong>Order reference</strong> {order_reference}</p>}
            {notification_state && <p className={`admin-notification-status admin-notification-${notification_state}`}>{notificationLabels[notification_state]}</p>}
            <p className="admin-message-text">{message}</p>
            {replies.length > 0 && <div className="admin-reply-history">
              <h3>Reply history</h3>
              {replies.map((reply) => <article key={reply.id}>
                <div className="admin-reply-heading"><strong>{reply.subject}</strong><span className={`admin-reply-state admin-reply-${reply.state}`}>{replyStatus[reply.state]}</span></div>
                <time dateTime={reply.created_at}>{formatDate.format(new Date(reply.created_at))}</time>
                <p>{reply.body}</p>
              </article>)}
            </div>}
            <ContactReplyForm messageId={id} email={email} initialSubject={`Re: ${contactTopics[topic] || topic} | Furniture.`} />
          </div>
        </details>
      ))}
      {!messages.length && <p className="admin-message-empty">No contact messages yet.</p>}
    </section>
  );
}
