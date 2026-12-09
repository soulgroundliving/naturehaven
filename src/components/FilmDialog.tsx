import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Close } from '@/components/icons';
import { useLanguage } from '@/contexts/LanguageContext';

interface FilmDialogProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  src: string;
  poster: string;
  title: string;
  closeLabel: string;
}

type PanelProps = Omit<FilmDialogProps, 'open'>;

// Native modal focus handling includes the video's browser-owned controls.
// A selector-based Tab trap cannot enumerate those shadow-DOM controls.
const FilmPanel: React.FC<PanelProps> = ({ onClose, triggerRef, src, poster, title, closeLabel }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = triggerRef.current;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [triggerRef]);

  return createPortal(
    <dialog ref={dialogRef} aria-label={title}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClose={event => {
        // close() queues an event: ignore cleanup/unmount and a StrictMode
        // reopen, but keep parent state in sync after real native dismissal.
        if (event.currentTarget.isConnected && !event.currentTarget.open) onClose();
      }}
      className="fixed inset-0 m-0 hidden h-[100dvh] max-h-none w-full max-w-none flex-col items-center overflow-hidden border-0 bg-dark-charcoal p-0 text-pure-white open:flex backdrop:bg-black/70">
      <div className="flex w-full flex-none justify-end px-3 pt-2">
        <button type="button" onClick={onClose} aria-label={closeLabel} autoFocus
          className="flex h-11 w-11 items-center justify-center text-pure-white/85 transition-colors duration-200 hover:text-pure-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          <Close size={24} />
        </button>
      </div>
      <div className="flex min-h-0 w-full flex-1 items-center justify-center px-3 pb-4">
        <video src={src} poster={poster} aria-label={title} controls autoPlay playsInline preload="metadata"
          className="aspect-[9/16] max-h-full max-w-full bg-pure-white object-contain" />
      </div>
    </dialog>, document.body,
  );
};

// Older browsers get an explicit, non-modal link to the same clip rather than
// a blank overlay or a custom trap that prevents native media controls.
const FilmFallback: React.FC<PanelProps> = ({ onClose, triggerRef, src, title, closeLabel }) => {
  const { lang } = useLanguage();
  const linkRef = useRef<HTMLAnchorElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const trigger = triggerRef.current;
    linkRef.current?.focus({ preventScroll: true });
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
    };
    document.addEventListener('keydown', cancel);
    return () => {
      document.removeEventListener('keydown', cancel);
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [triggerRef]);
  return createPortal(
    <section aria-label={title} className="fixed inset-x-4 bottom-6 z-[200] mx-auto max-w-md rounded-xl border border-dark-charcoal/20 bg-pure-white p-5 text-dark-charcoal shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <p className="font-sans text-sm leading-relaxed">{lang === 'th' ? 'เบราว์เซอร์นี้เปิดเครื่องเล่นในหน้าไม่ได้ สามารถเปิดคลิปโดยตรงได้' : 'This browser cannot open the in-page player. You can open the video directly.'}</p>
        <button type="button" onClick={onClose} aria-label={closeLabel} className="flex h-11 w-11 flex-none items-center justify-center"><Close size={24} /></button>
      </div>
      <a ref={linkRef} href={src} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center font-sans text-sm underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-charcoal">{lang === 'th' ? 'เปิดคลิป' : 'Open video'} — {title} ↗</a>
    </section>, document.body,
  );
};

const FilmDialog: React.FC<FilmDialogProps> = ({ open, ...rest }) => {
  if (!open) return null;
  const supportsModal = typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function';
  return supportsModal ? <FilmPanel {...rest} /> : <FilmFallback {...rest} />;
};

export default FilmDialog;
