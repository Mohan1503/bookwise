import { useState } from 'react';

/** Runs one action at a time and keeps the message to show under a form: { text, error }. */
export default function useFormSubmit() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ text: '', error: false });

  async function run(action, done) {
    setBusy(true);
    setMessage({ text: '', error: false });
    try {
      await action();
      setMessage({ text: done, error: false });
      return true;
    } catch (error) {
      setMessage({ text: error.message, error: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, message, setMessage, run };
}
