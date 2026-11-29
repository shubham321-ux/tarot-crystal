import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Modal, Button } from '#components/ui';

const Ctx = createContext(null);

/** toast.success('Saved') / toast.error(msg)   and   if (await confirm({ title, message, danger })) ... */
export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const resolver = useRef(null);

  const push = useCallback((type, message) => {
    const id = crypto.randomUUID();
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === 'error' ? 7000 : 3500);
  }, []);

  const toast = { success: (m) => push('success', m), error: (m) => push('error', m), info: (m) => push('info', m) };
  const confirm = (opts) => new Promise((resolve) => { resolver.current = resolve; setDialog(opts); });
  const close = (v) => { resolver.current?.(v); setDialog(null); };

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`toast ${t.type}`}>{t.message}</div>)}</div>
      <Modal
        open={!!dialog} title={dialog?.title || 'Are you sure?'} onClose={() => close(false)}
        footer={<><Button onClick={() => close(false)}>Cancel</Button><Button variant={dialog?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{dialog?.confirmText || 'Confirm'}</Button></>}
      >
        <p style={{ margin: 0 }}>{dialog?.message}</p>
      </Modal>
    </Ctx.Provider>
  );
}
export const useFeedback = () => useContext(Ctx);
