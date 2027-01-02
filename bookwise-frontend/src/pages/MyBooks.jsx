import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FilePlus2, HandHeart, LockKeyhole, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import useFormSubmit from '../hooks/useFormSubmit';
import { addMyBook, listMyBooks, MAX_PDF_MB, removeMyBook, renameMyBook } from '../reader/myBooks';
import './MyBooks.css';

/** A reader's own PDFs, kept on this device only. */
export default function MyBooks() {
  const { user } = useAuth();
  const shelf = useApiData(() => listMyBooks(user.id), [user.id]);
  const { busy, message, setMessage, run } = useFormSubmit();
  const [adding, setAdding] = useState('');
  const [dragging, setDragging] = useState(false);
  const picker = useRef(null);
  const books = shelf.data ?? [];

  async function add(files) {
    if (busy || !files.length) return;
    const problems = [];
    let added = 0;
    await run(async () => {
      for (const file of files) {
        setAdding(file.name);
        try {
          await addMyBook(user.id, file);
          added += 1;
        } catch (error) {
          problems.push(error.message);
        }
      }
    }, '');
    setAdding('');
    if (added) shelf.reload();
    if (problems.length) setMessage({ text: problems.join(' '), error: true });
    else setMessage({ text: added === 1 ? 'Added. It is ready to read.' : `${added} books added. They are ready to read.`, error: false });
  }

  function remove(book) {
    if (!window.confirm(`Remove “${book.title}” from My books? Your page, bookmarks and highlights in it go too. The PDF you added it from is not touched.`)) return;
    run(() => removeMyBook(user.id, book.id).then(shelf.reload), 'Removed.');
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    add([...event.dataTransfer.files]);
  }

  return (
    <section
      className={`section my-books${dragging ? ' is-dragging' : ''}`}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
      onDrop={handleDrop}
    >
      <div className="container">
        <header className="my-books__head">
          <div>
            <h1 className="section-title">My books</h1>
            <p>Add your own PDFs and read them here, with the backgrounds, listening, bookmarks and highlights.</p>
          </div>
          <button type="button" className="btn btn--primary btn--lg" disabled={busy} onClick={() => picker.current.click()}>
            <FilePlus2 size={18} aria-hidden="true" /> {adding ? 'Adding…' : 'Add a PDF'}
          </button>
          <input
            ref={picker}
            id="my-books-file"
            type="file"
            accept="application/pdf,.pdf"
            multiple
            hidden
            onChange={(event) => {
              const files = [...event.target.files];
              event.target.value = ''; // so the same file can be chosen again
              add(files);
            }}
          />
        </header>

        <p className="my-books__private">
          <LockKeyhole size={18} aria-hidden="true" />
          <span>
            <strong>Private, and only on this device.</strong> Your PDFs are not sent to Bookoleaf. If you ask the AI about a line, only that text and a little around it is sent. To read one on
            another phone or computer, add it there too. Clearing this site&rsquo;s browser data removes them, so keep
            your original files.
          </span>
        </p>

        <p role={message.error ? 'alert' : 'status'} className={`my-books__message${message.error ? ' is-error' : ''}`}>
          {adding ? `Opening “${adding}”…` : message.text}
        </p>

        {shelf.error ? <p className="my-books__message is-error" role="alert">{shelf.error}</p> : null}

        {shelf.data && !books.length ? (
          <div className="my-books__empty">
            <h2>No books here yet</h2>
            <p>Choose a PDF from your device, or drop one on this page. It can be up to {MAX_PDF_MB} MB.</p>
          </div>
        ) : null}

        <ul className="my-books__list">
          {books.map((book) => (
            <MyBook key={book.id} book={book} owner={user.id} busy={busy} onRemove={() => remove(book)} onRenamed={shelf.reload} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function MyBook({ book, owner, busy, onRemove, onRenamed }) {
  const [editing, setEditing] = useState(false);
  const { busy: saving, message, run } = useFormSubmit();
  const percent = book.page ? Math.max(1, Math.round((book.page / book.totalPages) * 100)) : 0;
  const readTo = `/my-books/${book.id}`;

  async function rename(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (await run(() => renameMyBook(owner, book.id, { title: data.get('title'), author: data.get('author') }), '')) {
      setEditing(false);
      onRenamed();
    }
  }

  return (
    <li className="my-book">
      <Link to={readTo} className="my-book__cover" aria-hidden="true" tabIndex={-1}><Cover blob={book.cover} /></Link>
      {editing ? (
        <form className="my-book__body" onSubmit={rename}>
          <div className="field">
            <label className="field__label" htmlFor={`title-${book.id}`}>Title</label>
            <input id={`title-${book.id}`} name="title" className="input" defaultValue={book.title} maxLength={255} required autoFocus />
          </div>
          <div className="field">
            <label className="field__label" htmlFor={`author-${book.id}`}>Author (optional)</label>
            <input id={`author-${book.id}`} name="author" className="input" defaultValue={book.author} maxLength={255} />
          </div>
          {message.error ? <p className="my-books__message is-error" role="alert">{message.text}</p> : null}
          <div className="my-book__actions">
            <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>Save name</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="my-book__body">
          <div>
            <h2><Link to={readTo}>{book.title}</Link></h2>
            {book.author ? <p>{book.author}</p> : null}
          </div>
          <p className="my-book__place">
            {book.page ? `Page ${book.page} of ${book.totalPages}` : `${book.totalPages} ${book.totalPages === 1 ? 'page' : 'pages'}, not started`}
            <span className="my-book__bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
          </p>
          {book.hasText ? null : <p className="my-book__note">This one is pictures of pages, so it can&rsquo;t be read aloud or highlighted.</p>}
          <div className="my-book__actions">
            <Link to={readTo} className="btn btn--primary btn--sm">
              <BookOpen size={15} aria-hidden="true" /> {book.page > 1 ? 'Continue' : 'Read'}
            </Link>
            <Link to={`/contribute?mine=${book.id}`} className="btn btn--secondary btn--sm">
              <HandHeart size={15} aria-hidden="true" /> Give to Bookoleaf
            </Link>
            <span className="my-book__tools">
              <button type="button" onClick={() => setEditing(true)} aria-label={`Rename ${book.title}`} title="Rename"><Pencil size={17} /></button>
              <button type="button" onClick={onRemove} disabled={busy} aria-label={`Remove ${book.title}`} title="Remove"><Trash2 size={17} /></button>
            </span>
          </div>
        </div>
      )}
    </li>
  );
}

function Cover({ blob }) {
  const image = useRef(null);
  useEffect(() => {
    if (!blob) return undefined;
    const url = URL.createObjectURL(blob);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return <img ref={image} alt="" />;
}
