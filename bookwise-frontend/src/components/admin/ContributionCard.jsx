import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { fetchContributionFile } from '../../services/api';
import { formatBytes, formatDate } from '../../utils/admin';
import { CONTRIBUTION_STATUS, LANGUAGES, RIGHTS } from '../../utils/community';

/** One book a reader sent. While it waits, the admin can look at it and accept or decline it. */
export default function ContributionCard({ item, onDecide, notify }) {
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const waiting = item.status === 'WAITING';
  const cover = useCover(item.id, waiting);

  async function openPdf() {
    // Opened before the download, or the browser would block it as a pop-up.
    const tab = window.open('', '_blank');
    try {
      const url = URL.createObjectURL(await fetchContributionFile(item.id, 'pdf'));
      if (tab) tab.location = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 10 * 60_000);
    } catch (error) {
      tab?.close();
      notify(error.message, 'error');
    }
  }

  async function decide(accept) {
    if (!accept && !window.confirm(`Decline “${item.title}”? Its PDF and cover will be deleted for good.`)) return;
    setBusy(true);
    await onDecide(item, accept, reply.trim());
    setBusy(false);
  }

  return (
    <li className="admin-sent">
      {cover ? <img className="admin-sent__cover" src={cover} alt={`Cover sent for ${item.title}`} /> : null}
      <div className="admin-sent__body">
        <p className="admin-sent__head">
          <strong>{item.title}</strong>
          <span className={`pill pill--${waiting ? 'warning' : item.status === 'ACCEPTED' ? 'success' : 'neutral'}`}>
            {waiting ? 'Waiting for you' : item.is_live ? 'In the library' : CONTRIBUTION_STATUS[item.status]}
          </span>
        </p>
        <dl>
          <div><dt>Author</dt><dd>{item.author_name}</dd></div>
          <div><dt>Contributed by</dt><dd>{item.reader_name}, <a href={`mailto:${item.reader_email}`}>{item.reader_email}</a>, {formatDate(item.created_at)}</dd></div>
          <div><dt>Name shown to readers</dt><dd>{item.credit_name}</dd></div>
          <div><dt>Permission</dt><dd>{RIGHTS[item.rights].replace(/^I /, 'The reader ').replace(' me ', ' the reader ')}{item.rights_note ? <span className="admin-sent__text">{item.rights_note}</span> : null}</dd></div>
          <div><dt>Language, category</dt><dd>{LANGUAGES.find(([code]) => code === item.language)?.[1] ?? item.language}, {item.category ?? 'not chosen'}</dd></div>
          <div><dt>Description</dt><dd className="admin-sent__text">{item.description}</dd></div>
          {!waiting && item.reply ? <div><dt>Your reply</dt><dd className="admin-sent__text">{item.reply}</dd></div> : null}
        </dl>
        {waiting ? (
          <>
            <button type="button" className="btn btn--secondary btn--sm" onClick={openPdf}>
              <FileText size={15} aria-hidden="true" /> Open the PDF ({formatBytes(item.pdf_size)})
            </button>
            <label className="field__label" htmlFor={`reply-${item.id}`}>Reply to the reader (optional)</label>
            <textarea id={`reply-${item.id}`} className="input" rows={2} maxLength={2000} value={reply} onChange={(event) => setReply(event.target.value)} />
            <div className="admin-sent__actions">
              <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => decide(true)}>Accept as a draft</button>
              <button type="button" className="btn btn--ghost btn--sm admin-danger" disabled={busy} onClick={() => decide(false)}>Decline</button>
            </div>
          </>
        ) : null}
        {item.book_id ? <Link to={`/admin/books/${item.book_id}`} className="btn btn--secondary btn--sm">{item.is_live ? 'Edit the book' : 'Check and publish the book'}</Link> : null}
      </div>
    </li>
  );
}

/** The cover needs the admin's token, so it is fetched and shown from a blob address. */
function useCover(id, wanted) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!wanted) return undefined;
    let active = true;
    let made = '';
    fetchContributionFile(id, 'cover')
      .then((blob) => {
        if (!active) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id, wanted]);
  return wanted ? url : '';
}
