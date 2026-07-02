// api.ts — all backend communication in one place.
// Why centralize this? If the base URL or an endpoint changes, you fix it here,
// not scattered across 10 components.

import axios from 'axios';
import { Target } from './types';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({ baseURL: BASE });

// Fetch all targets with their latest status
export async function fetchTargets(): Promise<Target[]> {
  const { data } = await api.get<Target[]>('/api/targets');
  return data;
}

// Register a new URL to monitor
export async function addTarget(name: string, url: string): Promise<Target> {
  const { data } = await api.post<Target>('/api/targets', { name, url });
  return data;
}

// Stop monitoring and delete a target
export async function deleteTarget(id: number): Promise<void> {
  await api.delete(`/api/targets/${id}`);
}
