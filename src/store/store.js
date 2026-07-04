import { configureStore } from '@reduxjs/toolkit';
import fixtureReducer from './slices/fixtureSlice';

export const store = configureStore({
  reducer: {
    fixtures: fixtureReducer,
  },
});
