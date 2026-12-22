import { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { IconButton } from './ui.jsx';

export function RecordForm({ spec, close, busy, action }) {
  const [vals, setVals] = useState({}),
    [err, setErr] = useState('');
  function change(key, value) {
    setVals((v) => ({ ...v, [key]: value }));
  }
  return (
    <div className="modal-shade" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <form
        className="form-modal"
        onSubmit={(e) => {
          e.preventDefault();
          action(async () => {
            await spec.onSubmit(vals);
          }, 'Saved in your little world ♡');
        }}
      >
        <IconButton label="Close" className="modal-x" onClick={close}>
          <X size={18} />
        </IconButton>
        <p className="eyebrow">JUST BETWEEN YOU TWO</p>
        <h2>{spec.title}</h2>
        <div className="modal-fields">
          {(spec.fields || []).map((f, i) => (
            <label key={i}>
              {f.label}
              {f.type === 'textarea' ? (
                <textarea
                  required={f.required}
                  placeholder={f.placeholder}
                  value={vals[f.name] || ''}
                  onChange={(e) => change(f.name, e.target.value)}
                />
              ) : f.type === 'file' ? (
                <input
                  type="file"
                  accept={f.accept || 'image/*,video/mp4,audio/*'}
                  required={f.required}
                  onChange={(e) => change('file', e.target.files[0])}
                />
              ) : (
                <input
                  type={f.type || 'text'}
                  required={f.required}
                  placeholder={f.placeholder}
                  value={vals[f.name] || ''}
                  onChange={(e) => change(f.name, e.target.value)}
                />
              )}
            </label>
          ))}
        </div>
        {err && <p className="form-alert">{err}</p>}
        <button className="primary-btn" disabled={busy}>
          {busy ? 'Saving…' : spec.submitLabel || 'Save'} <ArrowRight size={15} />
        </button>
      </form>
    </div>
  );
}

export function Modal({ modal, close, busy, action }) {
  return <RecordForm key={modal.title} spec={modal} close={close} busy={busy} action={action} />;
}
