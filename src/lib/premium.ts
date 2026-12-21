import type { User } from 'firebase/auth';
import type { GameCommand, GameResponse } from './gameGlobals';

export const UNLIMITED_FEATURE = 'anime_krillion_unlimited';
export interface EntitlementStatus {
  tier: string;
  features: string[];
}

async function request<T>(user: User, path: string, body: object): Promise<T> {
  const token = await user.getIdToken();
  const response = await fetch(path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'The account service is unavailable. Please try again.');
  return data as T;
}

export function billing<T>(user: User, action: string, values: object = {}): Promise<T> {
  return request<T>(user, '/api/billing', { action, ...values });
}

export function unlimitedGame(user: User, command: GameCommand): Promise<GameResponse> {
  return request<GameResponse>(user, '/api/unlimited', command);
}
