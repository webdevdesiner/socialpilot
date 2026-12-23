import { useEffect, useState } from 'react';
import { PauseCircle, PlayCircle, ShieldAlert, Wifi } from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { formatSaoPaulo } from '../lib/format';

type Dashboard = {
  connection: {
    connected: boolean;
    profile: { username?: string; name?: string } | null;
    errors: Record<string, string | undefined>;
  };
  stats: Record<string, number>;
  settings: {
    automationsPaused: boolean;
    dryRun: boolean;
    webhookLastReceivedAt?: string;
    webhookSubscribed?: boolean;
  };
  recentExecutions: Array<{
    id: string;
    result: string;
    status: string;
    dryRun: boolean;
    createdAt: string;
    automation?: { name: string };
  }>;
};

export function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState('');

  async function load() {
    try {
      setData((await api.dashboard()) as Dashboard);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function togglePause() {
    if (!data) return;
    await api.patchSettings({ automationsPaused: !data.settings.automationsPaused });
    await load();
  }

  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return <p className="text-slate-500">Carregando dashboard…</p>;

  const connected = data.connection.connected;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Visão geral das automações e da conexão Meta</p>
        </div>
        <button
          type="button"
          onClick={() => void togglePause()}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white ${
            data.settings.automationsPaused ? 'bg-emerald-600' : 'bg-amber-600'
          }`}
        >
          {data.settings.automationsPaused ? (
            <>
              <PlayCircle className="h-4 w-4" /> Retomar automações
            </>
          ) : (
            <>
              <PauseCircle className="h-4 w-4" /> Pausar todas
            </>
          )}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Mensagens recebidas" value={data.stats.messagesReceived} />
        <Stat label="Respostas enviadas" value={data.stats.messagesSent} />
        <Stat label="Automações ativas" value={data.stats.activeAutomations} />
        <Stat label="Eventos webhook (7d)" value={data.stats.webhookEventsWeek} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Conexão Meta">
          <motionConn connected={connected} profile={data.connection.profile} errors={data.connection.errors} />
        </Card>

        <Card title="Operação">
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-brand" />
              Modo:{' '}
              <strong>{data.settings.dryRun ? 'Simulação (DRY_RUN)' : 'Envios reais'}</strong>
            </li>
            <li className="flex items-center gap-2">
              <Wifi className="h-4 w-4 text-brand" />
              Webhook: último evento{' '}
              {formatSaoPaulo(data.settings.webhookLastReceivedAt)}
            </li>
            <li>
              Assinatura da conta:{' '}
              {data.settings.webhookSubscribed ? 'configuração solicitada' : 'não confirmada'}
            </li>
          </ul>
        </Card>
      </div>

      <Card title="Eventos recentes">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="py-2">Quando</th>
                <th>Regra</th>
                <th>Resultado</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentExecutions.map((row) => (
                <tr key={row.id} className="border-t border-slate-100">
                  <td className="py-2">{formatSaoPaulo(row.createdAt)}</td>
                  <td>{row.automation?.name ?? '—'}</td>
                  <td>
                    {row.result}
                    {row.dryRun ? ' (sim)' : ''}
                  </td>
                  <td>{row.status}</td>
                </tr>
              ))}
              {data.recentExecutions.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-slate-500">
                    Nenhum evento processado ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    </Card>
  );
}

function motionConn({
  connected,
  profile,
  errors,
}: {
  connected: boolean;
  profile: { username?: string; name?: string } | null;
  errors: Record<string, string | undefined>;
}) {
  return (
    <div className="space-y-2 text-sm">
      <p>
        Status:{' '}
        <span className={connected ? 'font-semibold text-emerald-700' : 'font-semibold text-red-700'}>
          {connected ? 'Conectado' : 'Falha na conexão'}
        </span>
      </p>
      {profile && (
        <p>
          Perfil: <strong>@{profile.username}</strong>
          {profile.name ? ` (${profile.name})` : ''}
        </p>
      )}
      {!connected && (
        <ul className="mt-2 list-disc pl-5 text-red-700">
          {Object.entries(errors)
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <li key={k}>
                {k}: {v}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}