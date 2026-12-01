import type { ReactElement } from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { baseApi } from '../api/baseApi';
import authReducer from '../store/slices/authSlice';

export function renderWithStore(ui: ReactElement) {
  const store = configureStore({
    reducer: { auth: authReducer, [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware),
  });

  return {
    user: userEvent.setup(),
    ...render(<Provider store={store}>{ui}</Provider>),
  };
}
