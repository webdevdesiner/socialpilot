import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Zap } from 'lucide-react';
import { api } from '../lib/api';
import { Switch } from '../components/ui/Switch';
import { triggerLabels } from '../lib/labels';
import { formatSaoPaulo } from '../lib/format';

type DashboardData = {
  connection: {
    connected: boolean;
    profile: {
      username?: string;
      name?: string;
      profilePictureUrl?: string;
    } | null;
  };
  stats: {
    messagesReceived: number;
    messagesSent: number;
    activeAutomations: number;
  };
  settings: {
    automationsPaused: boolean;
    dryRun: boolean;
  };
  automations: Array<{ id: string; name: string; status: string; triggerType: string }>;
  recentExecutions: Array<{
    id: string;
    result: string;
    dryRun: boolean;
    createdAt: string;
    automation?: { name: string };
  }>;
};

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData((await api.dashboard()) as DashboardData);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleGlobal(paused: boolean) {
    await api.patchSettings({ automationsPaused: paused });
    await load();
  }

  async function toggleRule(id: string, active: boolean) {
    await api.toggleAutomation(id, active);
    await load();
  }

  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return <p className="text-slate-500">Carregando painel…</p>;

  const profile = data.connection.profile;
  const operating = data.connection.connected && !data.settings.automationsPaused;

  return (
    <div className="space-y-5">
      <section className="card-surface flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {profile?.profilePictureUrl ? (
            <img
              src={profile.profilePictureUrl}
              alt=""
              className="h-16 w-16 rounded-full border-2 border-white object-cover shadow-card"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand/15 text-xl font-bold text-brand">
              {(profile?.username ?? 'IG').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-ink md:text-[28px]">
              {profile?.name ?? 'Instagram conectado'}
            </h1>
            <p className="text-base text-slate-600">@{profile?.username ?? '—'}</p>
          </div>
        </div>
        <div className="sm:ml-auto">
          <span
            className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold ${
              data.connection.connected
                ? 'bg-success/10 text-success'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {data.connection.connected ? 'Conexão ativa' : 'Conexão indisponível'}
          </span>
        </div>
      </section>

      <section className="card-surface">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-ink">Operação</h2>
            <p className="mt-1 text-sm text-slate-600">
              {operating
                ? 'Automações respondendo conforme suas regras'
                : data.settings.automationsPaused
                  ? 'Todas as automações estão pausadas'
                  : 'Verifique a conexão com a Meta'}
            </p>
            {data.settings.dryRun && (
              <p className="mt-2 text-sm font-medium text-amber-700">Modo simulação ativo — sem envios reais</p>
            )}
          </div>
          <Switch
            id="global-pause"
            label={data.settings.automationsPaused ? 'Retomar tudo' : 'Pausar tudo'}
            checked={!data.settings.automationsPaused}
            onChange={(on) => void toggleGlobal(!on)}
          />
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Mensagens recebidas" value={data.stats.messagesReceived} />
        <StatCard label="Respostas enviadas" value={data.stats.messagesSent} />
      </div>

      <section className="card-surface">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-ink">Suas automações</h2>
          <Link
            to="/automations"
            className="tap-target inline-flex items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            Nova automação
          </Link>
        </div>
        <ul className="divide-y divide-slate-100">
          {data.automations.map((rule) => {
            const active = rule.status === 'ACTIVE';
            return (
            <li
              key={rule.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-4 ${
                active ? 'bg-white' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className={`font-medium ${active ? 'text-ink' : 'text-slate-500'}`}>{rule.name}</p>
                <p className={`text-sm ${active ? 'text-slate-500' : 'text-slate-400'}`}>
                  {triggerLabels[rule.triggerType] ?? rule.triggerType}
                  {!active && ' · Desligada'}
                </p>
              </div>
              <Switch
                label={active ? 'Ligada' : 'Desligada'}
                checked={active}
                onChange={(on) => void toggleRule(rule.id, on)}
              />
            </li>
            );
          })}
        </ul>
      </section>

      <section className="card-surface">
        <h2 className="mb-3 text-xl font-semibold text-ink">Atividade recente</h2>
        <ul className="space-y-3">
          {data.recentExecutions.map((row) => (
            <li key={row.id} className="flex items-start gap-3 text-sm">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <div>
                <p className="text-ink">
                  <strong>{row.automation?.name ?? 'Sistema'}</strong> — {row.result}
                  {row.dryRun ? ' (simulação)' : ''}
                </p>
                <p className="text-slate-500">{formatSaoPaulo(row.createdAt)}</p>
              </div>
            </li>
          ))}
          {data.recentExecutions.length === 0 && (
            <p className="text-sm text-slate-500">Nenhuma atividade ainda.</p>
          )}
        </ul>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <motionStat className="card-surface">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-ink">{value}</p>
    </motionStat>
  );
}

function motionStat({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <article className={className}>{children}</article>;
}