import { prettyDateTime } from "../utils/dates.js";

// One notice. Edit and Delete buttons appear only when the server says it is yours (notice.mine).
export default function NoticeCard({ notice, onEdit, onDelete, showCategory = false }) {
  return (
    <article className="notice">
      <header className="notice-head">
        <h3>{notice.title}</h3>
        {showCategory && (
          <span className={`tag ${notice.category === "hostel" ? "ok" : "warn"}`}>
            {notice.category === "hostel" ? "Hostel" : "Mess"}
          </span>
        )}
      </header>
      <p className="notice-body">{notice.body}</p>
      <footer className="notice-foot">
        <small>
          {notice.postedByName} · {prettyDateTime(notice.createdAt)}
          {notice.edited && " · edited"}
        </small>
        {notice.mine && (
          <span className="row-actions">
            <button type="button" className="link-btn" onClick={() => onEdit(notice)}>Edit</button>
            <button type="button" className="link-btn" onClick={() => onDelete(notice)}>Delete</button>
          </span>
        )}
      </footer>
    </article>
  );
}