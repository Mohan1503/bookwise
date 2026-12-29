import { useCallback, useEffect, useState } from 'react';
import useApiData from '../hooks/useApiData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { getAuthToken, getReaderBackground, listReadingBackgrounds, saveReaderBackground } from '../services/api';
import { SCENERY } from './scenery';

/**
 * The reader's reading background.
 *
 * The saved choice is restored as soon as the reader opens, so the same look
 * comes back on the next visit. The catalogue of published backgrounds only
 * loads when the selection panel is opened (no images are fetched before that).
 * Built-in nature scenes are remembered in this browser; uploaded backgrounds are
 * saved to the reader's account.
 * `applied` is what should be shown: a hovered preview, else the saved choice.
 */
export function useReadingBackground(panelOpen = false) {
  const [saved, setSaved] = useState(null); // the uploaded background saved to the account, if any
  const [sceneId, setSceneId] = useLocalStorage('bookwise.reader.scene', null); // a built-in scene, which wins here
  const selected = SCENERY.find((scene) => scene.id === sceneId) ?? saved; // null = default
  const [preview, setPreview] = useState(undefined); // hovered choice: a background, null (default) or undefined (none)
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Restore the reader's preference on mount. If it was deleted or is no longer
  // published, the backend answers with the default (null) and nothing is applied.
  useEffect(() => {
    if (!getAuthToken()) return undefined;
    let active = true;
    getReaderBackground()
      .then((preference) => {
        if (active) setSaved(preference?.background ?? null);
      })
      .catch(() => {
        // Signed out or offline: read with the default background.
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
    setSceneId(null);
    if (!background && !saved) return; // already the default on the account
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
