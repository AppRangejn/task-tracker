import { createContext } from 'react';
import type { RealtimeSocket } from '../types/realtime.types';

export const RealtimeContext = createContext<RealtimeSocket | null>(null);
