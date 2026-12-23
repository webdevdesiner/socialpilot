import { FormEvent, useState } from 'react';
import { api } from '../lib/api';

export function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.login(username, password);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-card border border-slate-200 bg-white p-8 shadow-card"
      >
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">SocialPilot FG</p>
          <h1 className="mt-2 text-[28px] font-bold leading-tight text-ink">Painel comercial</h1>
          <p className="mt-2 text-base text-slate-600">
            Gerencie automações do Instagram de forma simples e segura.
          </p>
        </div>

        <label className="block text-sm font-medium text-slate-700">
          Usuário
          <input
            className="tap-target mt-2 w-full rounded-xl border border-slate-200 px-4 text-base text-ink"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-slate-700">
          Senha
          <input
            type="password"
            className="tap-target mt-2 w-full rounded-xl border border-slate-200 px-4 text-base text-ink"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="tap-target mt-8 w-full rounded-xl bg-brand text-base font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {loading ? 'Entrando…' : 'Entrar'}
        </button>

        <p className="mt-6 text-center text-sm text-slate-500">
          Senha inicial no servidor (README). Altere após o primeiro acesso.
        </p>
      </form>
    </div>
  );
}