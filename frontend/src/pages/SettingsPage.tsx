import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { formatSaoPaulo } from '../lib/format';

export function SettingsPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [test, setTest] = useState<Record<string, unknown> | null>(null);
  const [simText, setSimText] = useState('orçamento para site');

  async function load() {
    setData((await api.settings()) as Record<string, unknown>);
  }

  useEffect(() => {
    void load();
  }, []);

  const settings = (data?.settings ?? {}) as {
    dryRun?: boolean;
    automationsPaused?: boolean;
    rateLimitPerMinute?: number;
  };
  const envInfo = (data?.envInfo ?? {}) as Record<string, unknown>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Configurações</h1>
        <p className="text-sm text-slate-500">API, webhooks, limites e simulador local</p>
      </div>

      <Card title="Conexão">
        <button
          type="button"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white"
          onClick={() => void api.testConnection().then((r) => setTest(r as Record<string, unknown>))}
        >
          Testar conexão
        </button>
        {test && (
          <pre className="mt-3 max-h-64 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
            {JSON.stringify(test, null, 2)}
          </pre>
        )}
      </Card>

      <Card title="Modo de operação">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.dryRun ?? true}
            onChange={(e) => void api.patchSettings({ dryRun: e.target.checked }).then(load)}
          />
          Simulação (bloqueia envios reais no painel)
        </label>
        <p className="mt-2 text-xs text-slate-500">
          Para permitir envios reais, defina também AUTOMATION_DRY_RUN=false no .env e reinicie.
        </p>
        <label className="mt-4 block text-sm">
          Limite por minuto
          <input
            type="number"
            className="mt-1 w-32 rounded-lg border px-3 py-2"
            value={settings.rateLimitPerMinute ?? 30}
            onChange={(e) =>
              void api.patchSettings({ rateLimitPerMinute: Number(e.target.value) }).then(load)
            }
          />
        </label>
      </Card>

      <Card title="Simulador de webhook (autenticado)">
        <textarea
          className="w-full rounded-lg border px-3 py-2 text-sm"
          rows={2}
          value={simText}
          onChange={(e) => setSimText(e.target.value)}
        />
        <button
          type="button"
          className="mt-2 rounded-lg border border-brand px-4 py-2 text-sm text-brand"
          onClick={() =>
            void api.simulateWebhook({ type: 'message', text: simText, senderIgsid: 'sim_user_1' })
          }
        >
          Simular Direct com palavra-chave
        </button>
      </Card>

      <Card title="Ambiente">
        <ul className="space-y-1 text-sm text-slate-700">
          <li>Graph: {String(envInfo.graphVersion)}</li>
          <li>Conta: @{String(envInfo.instagramUsername)}</li>
          <li>App ID: {String(envInfo.metaAppId)}</li>
          <li>Config ID: {String(envInfo.metaConfigId ?? '—')}</li>
          <li>APP_BASE_URL: {String(envInfo.appBaseUrl)}</li>
          <li>App Secret configurado: {envInfo.hasAppSecret ? 'sim' : 'não'}</li>
        </ul>
      </Card>

      <Card title="PWA — instalação no celular">
        <ul className="list-disc pl-5 text-sm text-slate-700">
          <li>Android (Chrome): menu ⋮ → “Instalar app” ou “Adicionar à tela inicial”.</li>
          <li>iPhone (Safari): compartilhar → “Adicionar à Tela de Início”.</li>
          <li>Automações rodam no servidor; o PWA é o painel de controle.</li>
        </ul>
        <p className="mt-2 text-xs text-slate-500">
          Webhook último evento: {formatSaoPaulo((data?.settings as { webhookLastReceivedAt?: string })?.webhookLastReceivedAt)}
        </p>
      </Card>

      <Card title="Integração Meta (callbacks)">
        <ul className="space-y-2 text-sm text-slate-700">
          <li>
            <strong>Webhook callback:</strong> <code>{String(envInfo.appBaseUrl)}/webhooks/instagram</code>
          </li>
          <li>
            <strong>OAuth redirect:</strong> configure no painel (mesmo domínio HTTPS) ex.{' '}
            <code>{String(envInfo.appBaseUrl)}/api/oauth/callback</code> (fluxo futuro)
          </li>
          <li>Verify Token: valor de META_WEBHOOK_VERIFY_TOKEN no .env (não exibido).</li>
        </ul>
      </Card>
    </div>
  );
}