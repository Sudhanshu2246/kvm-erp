import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store, useAppDispatch, useAppSelector } from '@/connection/store';
import { refreshSessionThunk } from '@/connection/thunks/authThunks';
import { ToastContainer } from '@/components/ui';
import { ErrorBoundary } from '@/pages/errors/ErrorBoundary';
import { AppRoutes } from '@/routes/routes';

function AppBootstrapper() {
  const dispatch = useAppDispatch();
  const initialized = useAppSelector((s) => s.auth.initialized);

  useEffect(() => {
    if (!initialized) {
      dispatch(refreshSessionThunk());
    }
  }, [dispatch, initialized]);

  return (
    <>
      <ToastContainer />
      <AppRoutes />
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <BrowserRouter>
          <AppBootstrapper />
        </BrowserRouter>
      </Provider>
    </ErrorBoundary>
  );
}

export default App;
