import { useEffect, useRef, useState } from 'react';

interface AddResearchAreaDialogProps {
  parentLabel: string;
  onClose: () => void;
  onSubmit: (label: string) => void;
}

export default function AddResearchAreaDialog({ parentLabel, onClose, onSubmit }: AddResearchAreaDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [label, setLabel] = useState('');

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-research-title"
      onCancel={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-violet-400/30 bg-[#14101f] p-6 text-white shadow-2xl backdrop:bg-black/70"
    >
      <form onSubmit={(event) => { event.preventDefault(); if (label.trim()) onSubmit(label.trim()); }}>
        <h2 id="add-research-title" className="text-xl font-bold">Agregar mi área</h2>
        <p className="mt-2 break-words text-sm text-white/70">Relacionada con {parentLabel}.</p>
        <label htmlFor="research-area-name" className="mt-5 block text-sm font-medium">Nombre del área de investigación</label>
        <input
          id="research-area-name"
          autoFocus
          required
          maxLength={100}
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Escribe el área que quieres explorar..."
          className="mt-2 w-full rounded-xl border border-violet-400/40 bg-white/5 px-3 py-3 text-base outline-none focus:border-violet-300"
        />
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-white/70 hover:bg-white/5">Cancelar</button>
          <button type="submit" disabled={!label.trim()} className="rounded-xl bg-primary px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-40">Agregar área</button>
        </div>
      </form>
    </dialog>
  );
}
