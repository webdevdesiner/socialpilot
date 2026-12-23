import { useCallback, useEffect, useState } from 'react';
import { Filter } from 'lucide-react';
import { api } from '../lib/api';
import { formatSaoPaulo } from '../lib/format';
import { eventTypeLabels, resultLabels, statusLabels, triggerLabels } from '../lib/labels';

type Row = {
  id: string;
  eventType: string;
  result: string;
  status: string;
  dryRun: boolean;
  errorMessage?: string | null;
  createdAt: string;
  automation?: { name: string };
  automationId?: string | null;
};

type AutomationOption = { id: string; name: string };

const resultOptions = [
  { value: '', label: 'Todos os resultados' },
  { value: 'SENT', label: 'Enviado' },
  { value: 'SIMULATED', label: 'Simulação' },
  { value: 'SKIPPED', label: 'Ignorado' },
  { value: 'FAILED', label: 'Erro' },
  { value: 'BLOCKED', label: 'Bloqueado' },
];

export function HistoryPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [automations, setAutomations] = useState<AutomationOption[]>([]);
  const [automationId, setAutomationId] = useState('');
  const [result, setResult] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (automationId) params.set('automationId', automationId);
    if (result) params.set('result', result);
    if (from) params.set('from', new Date(from).toISOString());
    if (to) params.set('to', new Date(`${to}T23:59:59`).toISOString());
    const data = (await api.history(params)) as Row[];
    setRows(data);
    setLoading(false);
  }, [automationId, result, from, to]);

  useEffect(() => {
    void api.automations().then((r) => setAutomations(r as AutomationOption[]));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-[28px]">Histórico</h1>
        <p className="mt-1 text-base text-slate-600">
          Linha do tempo de envios, simulações e eventos ignorados.
        </p>
      </header>

      <section className="card-surface space-y-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Filter className="h-4 w-4 text-brand" />
          Filtros
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm text-slate-600">
            Automação
            <select
              className="tap-target mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-ink"
              value={automationId}
              onChange={(e) => setAutomationId(e.target.value)}
            >
              <option value="">Todas</option>
              {automations.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-slate-600">
            Resultado
            <select
              className="tap-target mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-ink"
              value={result}
              onChange={(e) => setResult(e.target.value)}
            >
              {resultOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-slate-600">
            De
            <input
              type="date"
              className="tap-target mt-1 w-full rounded-xl border border-slate-200 px-3 text-base"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label className="block text-sm text-slate-600">
            Até
            <input
              type="date"
              className="tap-target mt-1 w-full rounded-xl border border-slate-200 px-3 text-base"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>
      </section>

      {loading && <p className="text-sm text-slate-500">Carregando…</p>}

      <ol className="relative space-y-4 border-l-2 border-slate-200 pl-6">
        {rows.map((row) => (
          <li key={row.id} className="relative">
            <span
              className={`absolute -left-[1.65rem] top-2 h-3 w-3 rounded-full ring-4 ring-canvas ${dotColor(row)}`}
            />
            <article className="card-surface">
              <motionRowHeader row={row} />
              <p className="mt-2 text-sm text-slate-600">{describeHistoryRow(row)}</p>
              {row.errorMessage && (
                <p className="mt-2 text-sm text-red-700">{row.errorMessage}</p>
              )}
            </article>
          </li>
        ))}
        {!loading && rows.length === 0 && (
          <li className="text-base text-slate-500">Nenhum registro com estes filtros.</li>
        )}
      </ol>
    </div>
  );
}

function motionRowHeader({ row }: { row: Row }) {
  const resultLabel = resultLabels[row.result] ?? row.result;
  const statusLabel = statusLabels[row.status] ?? row.status;
  const chip =
    row.result === 'FAILED' || row.result === 'BLOCKED'
      ? 'bg-red-100 text-red-800'
      : row.dryRun || row.result === 'SIMULATED'
        ? 'bg-amber-100 text-amber-900'
        : row.result === 'SKIPPED'
          ? 'bg-slate-100 text-slate-700'
          : 'bg-success/10 text-success';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <time className="text-sm text-slate-500">{formatSaoPaulo(row.createdAt)}</time>
      <div className="flex flex-wrap gap-2">
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${chip}`}>
          {resultLabel}
          {row.dryRun && row.result !== 'SIMULATED' ? ' (sim.)' : ''}
        </span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">{statusLabel}</span>
      </div>
    </div>
  );
}

function describeHistoryRow(row: Row) {
  const kind = eventTypeLabels[row.eventType] ?? row.eventType;
  if (row.automation?.name) {
    return `${kind} · Regra “${row.automation.name}”`;
  }
  if (row.status === 'own_account_comment') {
    return `${kind} · Própria conta — automação não disparou`;
  }
  if (row.status === 'no_rule') {
    return `${kind} · Nenhuma regra ativa aplicou (ex.: resposta da automação ou sem regra ligada)`;
  }
  if (row.triggerType) {
    return `${kind} · ${triggerLabels[row.triggerType] ?? row.triggerType}`;
  }
  return `${kind} · Evento registrado`;
}

function dotColor(row: Row) {
  if (row.result === 'FAILED' || row.result === 'BLOCKED') return 'bg-red-500';
  if (row.status === 'own_account_comment') return 'bg-amber-500';
  if (row.dryRun || row.result === 'SIMULATED') return 'bg-amber-500';
  if (row.result === 'SKIPPED') return 'bg-slate-400';
  return 'bg-success';
}