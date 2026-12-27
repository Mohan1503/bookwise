import { useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import useApiData from '../../hooks/useApiData';
import {
  createAdminReadingBackground,
  deleteAdminReadingBackground,
  fetchAdminReadingBackgroundImage,
  getAdminSettings,
  listAdminReadingBackgrounds,
  replaceAdminReadingBackgroundImage,
  setAdminReadingBackgroundPublished,
  updateAdminReadingBackground,
} from '../../services/api';
import { formatDate } from '../../utils/admin';

const CATEGORIES = ['Nature', 'Textures', 'Abstract', 'Minimal', 'Illustration', 'Other'];
const EMPTY_FORM = { name: '', description: '', category: 'Nature', display_order: 0, is_active: true };

function sortBackgrounds(items) {
  return [...items].sort(
    (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name),
  );
}

/** A background's image, fetched with the admin token so drafts can be previewed too. */
/** `version` changes when the background does, so a replaced image is fetched again. */
function BackgroundThumb({ backgroundId, version }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    fetchAdminReadingBackgroundImage(backgroundId)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [backgroundId, version]);

  return url
    ? <img src={url} alt="" loading="lazy" decoding="async" />
    : <span className="admin-bg-card__placeholder" aria-hidden="true"><ImageIcon size={22} /></span>;
}

export default function AdminReadingBackgrounds() {
  const { notify } = useOutletContext();
  const backgrounds = useApiData(listAdminReadingBackgrounds, []);
  const system = useApiData(getAdminSettings, []);
  const settings = system.data;

  const [form, setForm] = useState(null); // null | { id?, name, description, category, display_order, is_active }
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [busy, setBusy] = useState(false);
  const filePreviewRef = useRef('');
  const fileInputRef = useRef(null);

  const items = useMemo(() => sortBackgrounds(backgrounds.data ?? []), [backgrounds.data]);
  const uploadsEnabled = settings?.uploads_enabled ?? true;

  useEffect(() => () => {
    if (filePreviewRef.current) URL.revokeObjectURL(filePreviewRef.current);
  }, []);

  function chooseFile(next) {
    if (filePreviewRef.current) URL.revokeObjectURL(filePreviewRef.current);
    filePreviewRef.current = next ? URL.createObjectURL(next) : '';
    setFilePreview(filePreviewRef.current);
    setFile(next);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function openCreate() {
    chooseFile(null);
    setForm({ ...EMPTY_FORM, display_order: items.length });
  }

  function openEdit(item) {
    chooseFile(null);
    setForm({
      id: item.id,
      name: item.name,
      description: item.description ?? '',
      category: item.category,
      display_order: item.display_order,
      is_active: item.is_active,
    });
  }

  function closeForm() {
    chooseFile(null);
    setForm(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      notify('Give the background a name.', 'error');
      return;
    }
    if (!form.id && !file) {
      notify('Choose an image to upload.', 'error');
      return;
    }
    setBusy(true);
    try {
      if (form.id) {
        await updateAdminReadingBackground(form.id, {
          name: form.name.trim(),
          description: form.description.trim() || null,
          category: form.category,
          display_order: Number(form.display_order) || 0,
          is_active: form.is_active,
        });
        if (file) {
          const data = new FormData();
          data.append('file', file);
          await replaceAdminReadingBackgroundImage(form.id, data);
        }
        notify('Background updated.');
      } else {
        const data = new FormData();
        data.append('file', file);
        data.append('name', form.name.trim());
        if (form.description.trim()) data.append('description', form.description.trim());
        data.append('category', form.category);
        data.append('display_order', String(Number(form.display_order) || 0));
        await createAdminReadingBackground(data);
        notify('Background uploaded as a draft. Publish it when it looks right.');
      }
      closeForm();
      backgrounds.reload();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function togglePublished(item) {
    try {
      await setAdminReadingBackgroundPublished(item.id, !item.is_published);
      notify(item.is_published
        ? `“${item.name}” is hidden from readers.`
        : `“${item.name}” is now available to readers.`);
      backgrounds.reload();
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  async function move(item, direction) {
    const reordered = [...items];
    const index = reordered.findIndex((entry) => entry.id === item.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= reordered.length) return;
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    try {
      const changes = reordered
        .map((entry, position) => (entry.display_order === position ? null : updateAdminReadingBackground(entry.id, { display_order: position })))
        .filter(Boolean);
      await Promise.all(changes);
      notify('Display order updated.');
      backgrounds.reload();
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete “${item.name}”? Readers using it return to the default background.`)) return;
    try {
      await deleteAdminReadingBackground(item.id);
      if (form?.id === item.id) closeForm();
      notify(`Deleted “${item.name}”.`);
      backgrounds.reload();
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page__intro">
        <p className="admin-page__lead">
          Upload images readers can place behind their books. Only published, active backgrounds appear in the reader.
        </p>
        <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
          <Plus size={15} aria-hidden="true" /> Add background
        </button>
      </div>

      {backgrounds.error ? <p className="admin-alert admin-alert--error" role="alert">{backgrounds.error}</p> : null}
      {uploadsEnabled ? null : (
        <p className="admin-alert admin-alert--warning">
          Uploads are disabled on this server. Set <code>ADMIN_UPLOADS_ENABLED=true</code> to add images.
        </p>
      )}

      <div className="admin-split">
        <section className="panel admin-card">
          <div className="admin-card__head">
            <h2 className="admin-card__title">All backgrounds</h2>
            <span className="admin-card__hint">{items.length} total</span>
          </div>

          {items.length === 0 ? (
            <div className="admin-empty">
              <ImageIcon size={26} aria-hidden="true" />
              <h3>No backgrounds yet</h3>
              <p>Upload your first image; readers see the default look until you publish it.</p>
            </div>
          ) : (
            <div className="admin-bg-grid" aria-busy={backgrounds.loading}>
              {items.map((item, index) => (
                <article key={item.id} className="admin-bg-card">
                  <div className="admin-bg-card__image"><BackgroundThumb backgroundId={item.id} version={item.image_url} /></div>
                  <div className="admin-bg-card__body">
                    <div className="admin-bg-card__title">
                      <strong>{item.name}</strong>
                      <span className={`admin-status${item.is_published ? ' admin-status--published' : ''}`}>
                        {item.is_published ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <small>
                      {item.category} · order {item.display_order} · {item.is_active ? 'active' : 'hidden'} · updated {formatDate(item.updated_at)}
                    </small>
                    {item.description ? <p className="admin-bg-card__desc">{item.description}</p> : null}
                    <div className="admin-bg-card__actions">
                      <button type="button" className="btn btn--secondary btn--sm" onClick={() => togglePublished(item)}>
                        {item.is_published ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                        {item.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => openEdit(item)}>
                        <Pencil size={14} aria-hidden="true" /> Edit
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => move(item, -1)} disabled={index === 0} aria-label={`Move ${item.name} up`}>
                        <ArrowUp size={14} aria-hidden="true" />
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => move(item, 1)} disabled={index === items.length - 1} aria-label={`Move ${item.name} down`}>
                        <ArrowDown size={14} aria-hidden="true" />
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm admin-danger" onClick={() => remove(item)} aria-label={`Delete ${item.name}`}>
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {form ? (
          <section className="panel admin-card admin-split__form">
            <div className="admin-card__head">
              <h2 className="admin-card__title">{form.id ? 'Edit background' : 'New background'}</h2>
              <button type="button" className="btn btn--ghost btn--sm" onClick={closeForm} aria-label="Close form">
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            <form className="admin-form" onSubmit={handleSubmit}>
              <div className="field">
                <label className="field__label" htmlFor="bg-name">Name</label>
                <input
                  id="bg-name"
                  className="input"
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. Morning forest"
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="bg-description">Description</label>
                <textarea
                  id="bg-description"
                  className="input admin-textarea"
                  rows={3}
                  maxLength={500}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="A short note about the image (optional)"
                />
              </div>
              <div className="admin-form__grid">
                <div className="field">
                  <label className="field__label" htmlFor="bg-category">Category</label>
                  <select id="bg-category" className="input" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                    {[...new Set([...CATEGORIES, form.category])].map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="bg-order">Display order</label>
                  <input
                    id="bg-order"
                    type="number"
                    min="0"
                    className="input"
                    value={form.display_order}
                    onChange={(event) => setForm({ ...form, display_order: event.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <span className="field__label">Image</span>
                <input
                  ref={fileInputRef}
                  id="bg-file"
                  type="file"
                  className="sr-only"
                  accept={(settings?.allowed_background_extensions ?? ['.png', '.jpg', '.jpeg', '.webp']).join(',')}
                  onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
                  disabled={!uploadsEnabled}
                />
                <div className="admin-row-actions">
                  <label htmlFor="bg-file" className={`btn btn--secondary btn--sm${uploadsEnabled ? '' : ' is-disabled'}`} aria-disabled={!uploadsEnabled}>
                    <Upload size={15} aria-hidden="true" /> {file ? file.name : form.id ? 'Replace image' : 'Choose image'}
                  </label>
                </div>
                <p className="field__hint">
                  {(settings?.allowed_background_extensions ?? ['.png', '.jpg', '.jpeg', '.webp']).join(', ')} up to {settings?.max_background_size_mb ?? 10} MB. WebP is smallest; wide images (about 16:9) look best.
                </p>
                <div className="admin-bg-preview">
                  {filePreview ? <img src={filePreview} alt="Selected image preview" /> : form.id ? <BackgroundThumb backgroundId={form.id} /> : null}
                </div>
              </div>

              {form.id ? (
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
                  />
                  <span>Active: readers may see it while it is published</span>
                </label>
              ) : null}

              <div className="admin-form__footer">
                <button type="button" className="btn btn--secondary" onClick={closeForm}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={busy}>
                  {busy ? 'Saving…' : form.id ? 'Save changes' : 'Upload background'}
                </button>
              </div>
            </form>
          </section>
        ) : null}
      </div>
    </div>
  );
}
