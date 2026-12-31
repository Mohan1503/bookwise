import { useState } from 'react';
import { formatDate } from '../../utils/admin';
import { REQUEST_STATUS } from '../../utils/community';

/** A book request or an idea, with the admin's status and reply. */
export default function RequestCard({ item, onSave }) {
  const [status, setStatus] = useState(item.status);
  const [reply, setReply] = useState(item.reply ?? '');
  const [busy, setBusy] = useState(false);
  const changed = status !== item.status || reply.trim() !== (item.reply ?? '');

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    await onSave(item, { status, reply: reply.trim() });
    setBusy(false);
  }

  return (
    <li className="admin-sent">
      <form className="admin-sent__body" onSubmit={save}>
        <p className="admin-sent__head">
          <strong>{item.kind === 'BOOK' ? item.title : 'Idea'}{item.author ? ` by ${item.author}` : ''}</strong>
          <span className={`pill pill--${item.status === 'NEW' ? 'warning' : item.status === 'DONE' ? 'success' : 'neutral'}`}>
            {item.status === 'NEW' ? 'Waiting for you' : REQUEST_STATUS[item.kind][item.status]}
          </span>
        </p>
        <small>{item.reader_name}, <a href={`mailto:${item.reader_email}`}>{item.reader_email}</a>, {formatDate(item.created_at)}</small>
        {item.message ? <p className="admin-sent__text">{item.message}</p> : null}
        <div className="admin-sent__answer">
          <div className="field">
            <label className="field__label" htmlFor={`status-${item.id}`}>Status</label>
            <select id={`status-${item.id}`} className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
              {Object.entries(REQUEST_STATUS[item.kind]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor={`answer-${item.id}`}>Reply to the reader</label>
            <textarea id={`answer-${item.id}`} className="input" rows={1} maxLength={2000} value={reply} onChange={(event) => setReply(event.target.value)} />
          </div>
          <button type="submit" className="btn btn--primary btn--sm" disabled={busy || !changed}>Save reply</button>
        </div>
      </form>
    </li>
  );
}
