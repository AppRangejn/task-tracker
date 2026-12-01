import { useContext } from 'react';
import { RealtimeContext } from '../realtime/RealtimeContext';

export const useRealtimeSocket = () => useContext(RealtimeContext);
