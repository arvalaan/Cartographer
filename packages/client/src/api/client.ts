async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || `Request failed: ${res.status}`);
  }

  return data as T;
}

export const api = {
  auth: {
    register: (username: string, password: string) =>
      request<{ player: { id: number; username: string } }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),

    login: (username: string, password: string) =>
      request<{ player: { id: number; username: string; progression_points: number } }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),

    logout: () =>
      request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  },

  world: {
    config: () =>
      request<{
        seed: string;
        width: number;
        height: number;
        noise_scale: number;
        octaves: number;
        persistence: number;
        lacunarity: number;
      }>('/api/world/config'),
  },

  game: {
    state: () => request<GameStateResponse>('/api/game/state'),
  },

  settlement: {
    place: (name: string, x: number, y: number) =>
      request<{ settlement: { id: number; name: string; x: number; y: number } }>('/api/settlement/place', {
        method: 'POST',
        body: JSON.stringify({ name, x, y }),
      }),
  },
};

export type GameStateResponse = {
  player: {
    id: number;
    username: string;
    progression_points: number;
  };
  settlement: {
    id: number;
    name: string;
    x: number;
    y: number;
    status: string;
    founded_at: number;
  } | null;
  resources: {
    wood: number;
    stone: number;
    food: number;
    iron_ore: number;
    leather: number;
    planks: number;
    iron_bars: number;
    weapons: number;
    armor: number;
    flour: number;
    bread: number;
    storage_capacity: number;
  } | null;
  buildings: Array<{
    id: number;
    type: string;
    status: string;
    x: number;
    y: number;
    health: number;
    completes_at: number | null;
  }>;
  settlers: Array<{
    id: number;
    name: string;
    age: number;
    health: number;
    morale: number;
    skill_farming: number;
    skill_woodcutting: number;
    skill_mining: number;
    skill_building: number;
    skill_fighting: number;
    task: string;
  }>;
  military_units: Array<{
    id: number;
    type: string;
    status: string;
    health: number;
    fighting_skill: number;
  }>;
  armies: Array<{
    id: number;
    status: string;
    x: number;
    y: number;
    destination_x: number;
    destination_y: number;
    arrives_at: number | null;
  }>;
  visible_objects: Array<{
    type: string;
    x: number;
    y: number;
    owner?: string;
    name?: string;
  }>;
  notifications: Array<{
    id: number;
    type: string;
    message: string;
    read: boolean;
    created_at: number;
  }>;
  pending_events: Array<{
    type: string;
    entity_id: string;
    completes_at: number;
    description: string;
  }>;
};
