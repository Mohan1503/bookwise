import { useCallback, useEffect, useState } from 'react';
import useApiData from '../hooks/useApiData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { getAuthToken, getReaderBackground, listReadingBackgrounds, saveReaderBackground } from '../services/api';
import { DEFAULT_SCENE, SCENERY } from './scenery';

const NO_BACKGROUND = 'none'; // remembered when a reader chooses to have no background

/**
 * The reader's reading background.
 *
 * The saved choice is restored as soon as the reader opens, so the same look
 * comes back on the next visit. The catalogue of published backgrounds only
 * loads when the selection panel is opened (no images are fetched before that).
 * Built-in nature scenes are remembered in this browser; uploaded backgrounds are
 * saved to the reader's account.
 * Readers who have not chosen yet get DEFAULT_SCENE.
 * `applied` is what should be shown: a hovered preview, else the saved choice.
 */
export function useReadingBackground(panelOpen = false) {
  const [saved, setSaved] = useState(null); // the uploaded background saved to the account, if any
  const [sceneId, setSceneId] = useLocalStorage('bookwise.reader.scene', null); // a built-in scene or NO_BACKGROUND, which win here
  const [restored, setRestored] = useState(() => !getAuthToken()); // is `saved` known yet?
  const fallback = saved ?? (restored ? DEFAULT_SCENE : null); // no flash of the default before an uploaded one
  const selected = SCENERY.find((scene) => scene.id === sceneId) ?? (sceneId === NO_BACKGROUND ? null : fallback); // null = no background
  const [preview, setPreview] = useState(undefined); // hovered choice: a background, null (no background) or undefined (none)
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Restore the reader's preference on mount. If it was deleted or is no longer
  // published, the backend answers with null and the default is shown.
  useEffect(() => {
    if (!getAuthToken()) return undefined;
    let active = true;
    getReaderBackground()
      .then((preference) => {
        if (active) setSaved(preference?.background ?? null);
      })
      .catch(() => {
        // Signed out or offline: read with the default background.
      })
      .finally(() => {
        if (active) setRestored(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // The published catalogue is only fetched while the panel is open.
  const catalogue = useApiData(
    () => (panelOpen ? listReadingBackgrounds() : Promise.resolve([])),
    [panelOpen],
  );

  const select = useCallback(async (background) => {
    setPreview(undefined);
    setSaveError('');
    if (SCENERY.includes(background)) {
      setSceneId(background.id);
      return;
    }
    setSceneId(background ? null : NO_BACKGROUND);
    if (!background && !saved) return; // nothing saved on the account to clear
    setSaved(background);
    if (!getAuthToken()) return; // a visitor keeps it for this visit
    setSaving(true);
    try {
      const preference = await saveReaderBackground(background?.id ?? null);
      setSaved(preference?.background ?? null);
    } catch (reason) {
      setSaved(saved); // the choice could not be saved: keep what was shown
      setSceneId(sceneId);
      setSaveError(reason.message);
    } finally {
      setSaving(false);
    }
  }, [saved, sceneId, setSceneId]);

  return {
    // A hovered card only previews while the panel is open.
    applied: panelOpen && preview !== undefined ? preview : selected,
    selected,
    backgrounds: [...SCENERY, ...(catalogue.data ?? [])],
    loadingList: panelOpen && catalogue.loading,
    saving,
    error: saveError,
    note: panelOpen && catalogue.error ? 'Other backgrounds can’t be loaded right now.' : '',
    select,
    setPreview,
  };
}
