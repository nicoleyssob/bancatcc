const BASE_URL = 'http://localhost:3001';

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const config: RequestInit = {
    ...options,
  };

  if (options.body) {
    config.headers = { 'Content-Type': 'application/json' };
  }

  const resp = await fetch(`${BASE_URL}${path}`, config);

  if (!resp.ok) {
    throw new Error(`Erro ${resp.status} em ${path}`);
  }

  if (options.method === 'DELETE' || resp.status === 204) {
    return undefined as T;
  }

  const texto = await resp.text();
  if (!texto.trim()) {
    return undefined as T;
  }

  return JSON.parse(texto) as T;
}