import { useState } from 'react';
import { Link } from 'react-router-dom';
import CommunityPage, { SentItem } from '../components/CommunityPage';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import useFormSubmit from '../hooks/useFormSubmit';
import { contributeBook, listCategories, listMyContributions, withdrawContribution } from '../services/api';
import { CONTRIBUTION_STATUS, LANGUAGES, RIGHTS } from '../utils/community';

const MB = 1024 * 1024;
const MAX_PDF_MB = 30;
const MAX_COVER_MB = 5;

export default function ContributeBook() {
  const { user } = useAuth();
  const [rights, setRights] = useState('OWN');
  const { busy, message, setMessage, run } = useFormSubmit();
  const categories = useApiData(listCategories);
  const sent = useApiData(() => (user ? listMyContributions() : Promise.resolve([])), [user?.id ?? '']);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    data.delete('agree');
    if (!data.get('category_id')) data.delete('category_id');
    const tooBig = data.get('pdf').size > MAX_PDF_MB * MB ? `The PDF can be up to ${MAX_PDF_MB} MB.`
      : data.get('cover').size > MAX_COVER_MB * MB ? `The cover image can be up to ${MAX_COVER_MB} MB.` : '';
    if (tooBig) {
      setMessage({ text: tooBig, error: true });
      return;
    }
    if (await run(() => contributeBook(data), 'Thank you! We will look at your book and reply on this page.')) {
      form.reset();
      setRights('OWN');
      sent.reload();
    }
  }

  function withdraw(item) {
    if (item.status === 'WAITING' && !window.confirm(`Take back “${item.title}”? Its PDF and cover will be deleted.`)) return;
    run(() => withdrawContribution(item.id).then(sent.reload), item.status === 'WAITING' ? 'Your book was taken back.' : 'Removed from your list.');
  }

  return (
    <CommunityPage
      title="Contribute a book"
      intro="Share a book with every reader of Bookoleaf. Send its PDF and cover, and if we accept it, your name appears on the book’s page as its contributor."
      signIn="You need a free account to send a book, so we can reply to you and thank you by name."
      error={sent.error}
      form={(
        <form className="community__card" onSubmit={submit}>
          <fieldset>
            <legend>About the book</legend>
            <div className="community__pair">
              <div className="field">
                <label className="field__label" htmlFor="book-title">Title</label>
                <input id="book-title" name="title" className="input" maxLength={255} required />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="book-author">Author</label>
                <input id="book-author" name="author_name" className="input" maxLength={255} required />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="book-language">Language</label>
                <select id="book-language" name="language" className="input" defaultValue="en">
                  {LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field__label" htmlFor="book-category">Category</label>
                <select id="book-category" name="category_id" className="input" defaultValue="">
                  <option value="">Not sure</option>
                  {(categories.data ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label className="field__label" htmlFor="book-description">What is it about?</label>
              <textarea id="book-description" name="description" className="input" rows={4} minLength={20} maxLength={4000} required />
            </div>
          </fieldset>

          <fieldset>
            <legend>Files</legend>
            <div className="field">
              <label className="field__label" htmlFor="book-pdf">The book, as a PDF (up to {MAX_PDF_MB} MB)</label>
              <input id="book-pdf" name="pdf" type="file" className="input" accept="application/pdf,.pdf" required />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="book-cover">Cover picture, as JPG, PNG or WebP (up to {MAX_COVER_MB} MB)</label>
              <input id="book-cover" name="cover" type="file" className="input" accept=".jpg,.jpeg,.png,.webp" required />
            </div>
          </fieldset>

          <fieldset>
            <legend>Permission and your name</legend>
            <div className="field">
              <label className="field__label" htmlFor="book-rights">Why may you share this book?</label>
              <select id="book-rights" name="rights" className="input" value={rights} onChange={(event) => setRights(event.target.value)}>
                {Object.entries(RIGHTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            {rights === 'OWN' ? null : (
              <div className="field">
                <label className="field__label" htmlFor="book-rights-note">
                  {rights === 'PERMISSION' ? 'Who gave you permission, and how can we check it?' : 'When did the author die, and where is the book from?'}
                </label>
                <textarea id="book-rights-note" name="rights_note" className="input" rows={3} maxLength={2000} required />
              </div>
            )}
            <div className="field">
              <label className="field__label" htmlFor="book-credit">Your name, as readers will see it</label>
              <input id="book-credit" name="credit_name" className="input" maxLength={100} required defaultValue={user?.name ?? ''} />
            </div>
            <label className="checkbox">
              <input type="checkbox" name="agree" required />
              <span>I have the right to share this book, and Bookoleaf may offer it to readers for free. I have read the <Link to="/terms" className="text-link">terms</Link>.</span>
            </label>
          </fieldset>

          <button type="submit" className="btn btn--primary btn--lg" disabled={busy}>{busy ? 'Sending… keep this page open' : 'Send my book'}</button>
          <p role={message.error ? 'alert' : 'status'} className={`community__message${message.error ? ' is-error' : ''}`}>{message.text}</p>
        </form>
      )}
      aside={(
        <section>
          <h2>What happens next</h2>
          <ol>
            <li>We read your book and check the permission.</li>
            <li>We reply here, whether we accept it or not.</li>
            <li>If we accept it, it joins the library with your name on its page.</li>
          </ol>
        </section>
      )}
      listTitle="Books you have sent"
      empty="None yet."
      items={sent.data}
      renderItem={(item) => {
        const accepted = item.status === 'ACCEPTED';
        return (
          <SentItem
            key={item.id}
            title={item.title}
            detail={`by ${item.author_name}`}
            status={item.is_live ? 'In the library' : CONTRIBUTION_STATUS[item.status]}
            tone={accepted ? 'success' : item.status === 'WAITING' ? 'warning' : 'neutral'}
            reply={item.reply}
          >
            {item.is_live ? <Link to={`/books/${item.book_id}`} className="btn btn--secondary btn--sm">See its page</Link> : null}
            {accepted ? null : (
              <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => withdraw(item)}>
                {item.status === 'WAITING' ? 'Take it back' : 'Remove'}
              </button>
            )}
          </SentItem>
        );
      }}
    />
  );
}
