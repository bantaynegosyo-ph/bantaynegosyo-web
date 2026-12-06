import Appsignal from '@appsignal/javascript';
import { plugin as windowEventsPlugin } from '@appsignal/plugin-window-events';

// Front-end error tracking with AppSignal.
// Set VITE_APPSIGNAL_FRONTEND_KEY in Netlify (Site configuration > Environment
// variables) to turn it on. Without the key, nothing is loaded or sent.
const key = import.meta.env.VITE_APPSIGNAL_FRONTEND_KEY;

export const appsignal = key
  ? new Appsignal({
      key,
      namespace: 'frontend',
      revision: import.meta.env.VITE_COMMIT_REF || undefined,
    })
  : null;

if (appsignal) {
  // Reports uncaught errors and unhandled promise rejections.
  appsignal.use(windowEventsPlugin());
}

// Sends an error React caught while rendering, with its component stack.
export function reportReactError(error, errorInfo) {
  if (!appsignal || !(error instanceof Error)) return;
  appsignal.sendError(error, (span) => {
    if (errorInfo?.componentStack) {
      span.setTags({ componentStack: errorInfo.componentStack.slice(0, 2000) });
    }
  });
}
