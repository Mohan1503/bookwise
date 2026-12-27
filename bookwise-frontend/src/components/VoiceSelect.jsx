/** "Microsoft Heera - English (India)" → "Heera"; "Google UK English Female" → "Google Female". */
function shortName(voice) {
  return voice.name
    .replace(/^Microsoft\s+/i, '')
    .replace(/\s+-\s+.*$/, '')
    .replace(/\b(?:UK|US)\s+English\b\s*/i, '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .trim() || voice.name;
}

function languageName(tag) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(tag.replace('_', '-')) ?? tag;
  } catch {
    return tag;
  }
}

/** Choose who reads aloud, from the voices this browser has; English ones come first. */
export default function VoiceSelect({ voices, value, onChange }) {
  const groups = new Map();
  for (const voice of voices) {
    const language = languageName(voice.lang);
    groups.set(language, [...(groups.get(language) ?? []), voice]);
  }
  const isEnglish = (list) => /^en\b|^en[-_]/i.test(list[0].lang);
  const sorted = [...groups].sort(
    ([nameA, a], [nameB, b]) => Number(isEnglish(b)) - Number(isEnglish(a)) || nameA.localeCompare(nameB),
  );
  const known = voices.some((voice) => voice.voiceURI === value);

  return (
    <select value={known ? value : ''} onChange={(event) => onChange(event.target.value)}>
      <option value="">Default voice</option>
      {sorted.map(([language, list]) => (
        <optgroup key={language} label={language}>
          {list.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{shortName(voice)}</option>)}
        </optgroup>
      ))}
    </select>
  );
}
