// Desde react-router/dom: así navigate(…, { flushSync }) usa ReactDOM.flushSync (transición de la fase 5)
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from './providers/AppProviders';
import { router } from './router';

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
