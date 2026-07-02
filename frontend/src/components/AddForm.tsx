import { useState, FormEvent } from 'react';

interface AddFormProps {
  onAdd: (name: string, url: string) => Promise<void>;
  adding: boolean;
  error: string | null;
}

// This component owns only UI state (the input values).
// The actual "add" logic lives in the useTargets hook — passed in as onAdd.
// This is the "controlled component" pattern: React state drives the input values,
// not the DOM. So we always know exactly what's in the form.
export default function AddForm({ onAdd, adding, error }: AddFormProps) {
  const [name, setName] = useState('');
  const [url, setUrl]   = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); // prevent browser page reload on form submit
    if (!name.trim() || !url.trim()) return;

    await onAdd(name.trim(), url.trim());

    // Only clear the form if the add succeeded (error is set by parent on failure)
    if (!error) {
      setName('');
      setUrl('');
    }
  };

  return (
    <div className="add-form">
      <h2>Add Monitor</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <input
            id="monitor-name"
            type="text"
            placeholder="Label (e.g. My Website)"
            value={name}
            onChange={e => setName(e.target.value)}
            disabled={adding}
          />
          <input
            id="monitor-url"
            type="text"
            placeholder="https://example.com"
            value={url}
            onChange={e => setUrl(e.target.value)}
            disabled={adding}
          />
          <button id="add-monitor-btn" type="submit" className="btn-add" disabled={adding}>
            {adding ? 'Adding...' : '+ Add'}
          </button>
        </div>
        {error && <p className="form-error">⚠ {error}</p>}
      </form>
    </div>
  );
}
