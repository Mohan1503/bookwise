import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import CommunityPage, { SentItem } from '../components/CommunityPage';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import useFormSubmit from '../hooks/useFormSubmit';
import { deleteMyRequest, listMyRequests, sendLibraryRequest } from '../services/api';
import { REQUEST_STATUS } from '../utils/community';

export default function RequestBook() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [kind, setKind] = useState('BOOK');
  const { busy, message, run } = useFormSubmit();
  const sent = useApiData(() => (user ? listMyRequests() : Promise.resolve([])), [user?.id ?? '']);
  const isBook = kind === 'BOOK';

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    if (await run(() => sendLibraryRequest({ ...fields, kind }), 'Sent. Our reply will appear on this page.')) {
      form.reset();
      sent.reload();
    }
  }

  return (
    <CommunityPage
      title="Request a book or share an idea"
      intro="Tell us which book you would like to read here, or how we could make Bookoleaf better. We read every message."
      signIn="With a free account we can reply to you, and you can see how your request is going."
      error={sent.error}
      form={(
        <form className="community__card" onSubmit={submit}>
          <div className="community__choice" role="radiogroup" aria-label="What would you like to send?">
            {[['BOOK', 'Request a book'], ['SUGGESTION', 'Share an idea']].map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          {isBook ? (
            <>
              <div className="field">
                <label className="field__label" htmlFor="request-title">Book title</label>
                <input id="request-title" name="title" className="input" maxLength={255} required defaultValue={searchParams.get('title') ?? ''} />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="request-author">Author (if you know it)</label>
                <input id="request-author" name="author" className="input" maxLength={255} />
              </div>
            </>
          ) : null}
          <div className="field">
            <label className="field__label" htmlFor="request-message">{isBook ? 'Anything else? (optional)' : 'Your idea'}</label>
            <textarea id="request-message" name="message" className="input" rows={isBook ? 3 : 6} maxLength={2000} required={!isBook} />
          </div>
          {isBook ? <p className="community__muted">We can only add books that are out of copyright, or that the owner lets us share.</p> : null}
          <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Sending…' : isBook ? 'Send request' : 'Send idea'}</button>
          <p role={message.error ? 'alert' : 'status'} className={`community__message${message.error ? ' is-error' : ''}`}>{message.text}</p>
        </form>
      )}
      aside={(
        <section>
          <h2>Do you have the book yourself?</h2>
          <p className="community__muted">If you wrote it, or have permission to share it, you can <Link to="/contribute" className="text-link">contribute it</Link> and be named on its page.</p>
        </section>
      )}
      listTitle="What you have sent"
      empty="Nothing yet."
      items={sent.data}
      renderItem={(item) => {
        const status = REQUEST_STATUS[item.kind][item.status];
        return (
          <SentItem
            key={item.id}
            title={item.title || 'Your idea'}
            detail={[item.author && `by ${item.author}`, item.message].filter(Boolean).join('\n')}
            status={status}
            tone={{ NEW: 'neutral', PLANNED: 'warning', DONE: 'success', DECLINED: 'neutral' }[item.status]}
            reply={item.reply}
          >
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => run(() => deleteMyRequest(item.id).then(sent.reload), 'Deleted.')}>Delete</button>
          </SentItem>
        );
      }}
    />
  );
}
