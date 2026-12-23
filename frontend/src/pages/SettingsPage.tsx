import { useEffect, useState } from 'react';
import { CheckCircle2, Globe, Shield, Smartphone, Webhook } from 'lucide-react';
import { api } from '../lib/api';
import { Switch } from '../components/ui/Switch';
import { formatSaoPaulo } from '../lib/format';

export function SettingsPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [test, setTest] = useState<{
    connected?: boolean;
    profile?: { username?: string } | null;
    errors?: Record<string, string | undefined>;
  } | null>(null);
  const [simText, setSimText] = useState('orçamento para site');
  const [testing, setTesting] = useState(false);

  async function load() {
    setData((await api.settings()) as Record<string, unknown>);
  }

  useEffect(() => {
    void load();
  }, []);

  const settings = (data?.settings ?? {}) as {
    dryRun?: boolean;
    automationsPaused?: boolean;
    allowSelfInteraction?: boolean;
    rateLimitPerMinute?: number;
    webhookLastReceivedAt?: string | null;
  };
  const envInfo = (data?.envInfo ?? {}) as Record<string, unknown>;
  const webhookSubscription = (data?.webhookSubscription ?? []) as Array<{ subscribed_fields?: string[] }>;
  const webhookError = data?.webhookSubscriptionError as string | undefined;

  const fields = webhookSubscription.flatMap((s) => s.subscribed_fields ?? []);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-[28px]">Configurações</h1>
        <p className="mt-1 text-base text-slate-600">
          Operação, limites e dados técnicos para integração com a Meta.
        </p>
      </header>

      <section className="card-surface space-y-4">
        <h2 className="text-lg font-semibold text-ink">Modo de operação</h2>
        <Switch
          label="Simulação no painel (não envia mensagens reais)"
          checked={settings.dryRun ?? true}
          onChange={(v) => void api.patchSettings({ dryRun: v }).then(load)}
        />
        <p className="text-sm text-slate-600">
          Para envios reais, defina também <code className="text-xs">AUTOMATION_DRY_RUN=false</code> no servidor e
          reinicie.
        </p>
        <Switch
          label="Permitir automação quando EU comento no meu post (modo teste)"
          checked={settings.allowSelfInteraction ?? false}
          onChange={(v) => void api.patchSettings({ allowSelfInteraction: v }).then(load)}
        />
        <p className="text-sm text-slate-600">
          Para validar como visitante real, prefira outra conta. Com esta opção ligada, seus comentários também disparam
          regras (respostas automáticas da própria conta não entram em loop).
        </p>
        <label className="block text-sm text-slate-600">
          Limite de respostas por minuto
          <input
            type="number"
            min={1}
            max={120}
            className="tap-target mt-1 w-full max-w-[8rem] rounded-xl border border-slate-200 px-3 text-base sm:w-32"
            value={settings.rateLimitPerMinute ?? 30}
            onChange={(e) =>
              void api.patchSettings({ rateLimitPerMinute: Number(e.target.value) }).then(load)
            }
          />
        </label>
      </section>

      <section className="card-surface space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <CheckCircle2 className="h-5 w-5 text-brand" />
          Conexão Instagram
        </h2>
        <button
          type="button"
          disabled={testing}
          className="tap-target rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          onClick={() => {
            setTesting(true);
            void api
              .testConnection()
              .then((r) => setTest(r as typeof test))
              .finally(() => setTesting(false));
          }}
        >
          {testing ? 'Testando…' : 'Testar conexão agora'}
        </button>
        {test && (
          <p className={`text-sm ${test.connected ? 'text-success' : 'text-red-600'}`}>
            {test.connected
              ? `Conectado como @${test.profile?.username ?? '—'}`
              : test.errors?.profile ?? test.errors?.assigned ?? 'Falha na conexão'}
          </p>
        )}
      </section>

      <section className="card-surface space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <Webhook className="h-5 w-5 text-brand" />
          Webhook e callbacks
        </h2>
        <p className="text-sm text-slate-600">
          Último evento recebido:{' '}
          <strong>{formatSaoPaulo(settings.webhookLastReceivedAt) || 'ainda não'}</strong>
        </p>
        <ul className="space-y-2 text-sm text-slate-700">
          <li>
            <span className="text-slate-500">URL do webhook:</span>
            <br />
            <code className="break-all text-xs">{String(envInfo.appBaseUrl)}/webhooks/instagram</code>
          </li>
          <li>
            <span className="text-slate-500">Campos inscritos:</span>{' '}
            {fields.length ? fields.join(', ') : webhookError ?? 'consulte o painel Meta'}
          </li>
          <li>
            Verify Token: configurado no servidor (<code className="text-xs">META_WEBHOOK_VERIFY_TOKEN</code>), não
            exibido por segurança.
          </li>
        </ul>
      </section>

      <section className="card-surface space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <Globe className="h-5 w-5 text-brand" />
          Ambiente
        </h2>
        <ul className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
          <li>Conta: @{String(envInfo.instagramUsername)}</li>
          <li>Graph API: v{String(envInfo.graphVersion)}</li>
          <li>App Meta ID: {String(envInfo.metaAppId)}</li>
          <li>Base pública: {String(envInfo.appBaseUrl)}</li>
          <li>App Secret: {envInfo.hasAppSecret ? 'configurado' : 'pendente'}</li>
          <li>Simulação no .env: {envInfo.automationDryRunEnv ? 'ativada' : 'desativada'}</li>
        </ul>
      </section>

      <section className="card-surface space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <Shield className="h-5 w-5 text-brand" />
          Simulador local (sem Meta)
        </h2>
        <textarea
          className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base"
          rows={2}
          value={simText}
          onChange={(e) => setSimText(e.target.value)}
        />
        <button
          type="button"
          className="tap-target rounded-xl border-2 border-brand px-5 text-sm font-semibold text-brand"
          onClick={() =>
            void api.simulateWebhook({ type: 'message', text: simText, senderIgsid: 'sim_user_1' })
          }
        >
          Simular Direct com palavra-chave
        </button>
      </section>

      <section className="card-surface space-y-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <Smartphone className="h-5 w-5 text-brand" />
          Instalar no celular (PWA)
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>Android: menu do Chrome → Instalar app.</li>
          <li>iPhone: Safari → Compartilhar → Adicionar à Tela de Início.</li>
          <li>Use o build de produção via HTTPS (ex.: ngrok na porta 3001).</li>
        </ul>
      </section>
    </div>
  );
}