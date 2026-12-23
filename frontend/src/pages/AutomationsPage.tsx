import { useEffect, useState } from 'react';
import { Bot, ChevronDown, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { Switch } from '../components/ui/Switch';
import { actionDescriptions, actionLabels, triggerDescriptions, triggerLabels } from '../lib/labels';

type Automation = {
  id: string;
  name: string;
  triggerType: string;
  keywords?: string | null;
  mediaId?: string | null;
  responseText: string;
  actionType: string;
  priority: number;
  status: string;
};

export function AutomationsPage() {
  const [items, setItems] = useState<Automation[]>([]);
  const [editing, setEditing] = useState<Automation | null>(null);
  const [advanced, setAdvanced] = useState(false);

  async function load() {
    setItems((await api.automations()) as Automation[]);
  }

  useEffect(() => {
    void load();
  }, []);

  async function toggle(id: string, active: boolean) {
    await api.toggleAutomation(id, active);
    await load();
  }

  async function save() {
    if (!editing) return;
    if (!editing.name.trim()) {
      alert('Digite um nome para identificar esta automação.');
      return;
    }
    await api.saveAutomation(editing.id || null, { ...editing, name: editing.name.trim() });
    setEditing(null);
    setAdvanced(false);
    await load();
  }

  async function remove(id: string, name: string) {
    if (!confirm(`Excluir a automação "${name}"? Esta ação não pode ser desfeita.`)) return;
    await api.deleteAutomation(id);
    await load();
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink md:text-[28px]">Automações</h1>
          <p className="mt-1 text-base text-slate-600">Ative regras com um toque. Prioridade menor vence.</p>
        </div>
        <button
          type="button"
          className="tap-target rounded-xl bg-brand px-5 text-sm font-semibold text-white"
          onClick={() => {
            setEditing({
              id: '',
              name: '',
              triggerType: 'DM_KEYWORD',
              keywords: '',
              responseText: '',
              actionType: 'SEND_DM',
              priority: 100,
              status: 'INACTIVE',
            });
            setAdvanced(false);
          }}
        >
          Nova regra
        </button>
      </header>

      {editing && (
        <section className="card-surface space-y-4">
          <h2 className="text-lg font-semibold">{editing.id ? 'Editar automação' : 'Nova automação'}</h2>
          <Field
            label="Nome"
            value={editing.name}
            placeholder="Ex.: Boas-vindas no Direct, Orçamento no comentário…"
            onChange={(name) => setEditing({ ...editing, name })}
          />
          <label className="block text-sm font-medium text-ink">
            Quando disparar
            <select
              className="tap-target mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-base"
              value={editing.triggerType}
              onChange={(e) => {
                const triggerType = e.target.value;
                let actionType = editing.actionType;
                if (!isCommentTrigger(triggerType)) actionType = 'SEND_DM';
                else if (!actionOptionsForTrigger(triggerType).includes(actionType)) {
                  actionType = 'REPLY_COMMENT';
                }
                setEditing({ ...editing, triggerType, actionType });
              }}
            >
              {Object.entries(triggerLabels).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-sm font-normal text-slate-500">
              {triggerDescriptions[editing.triggerType]}
            </span>
          </label>
          <label className="block text-sm font-medium text-ink">
            Mensagem de resposta
            <textarea
              className="mt-2 min-h-28 w-full rounded-xl border border-slate-200 px-4 py-3 text-base"
              value={editing.responseText}
              onChange={(e) => setEditing({ ...editing, responseText: e.target.value })}
            />
          </label>
          {needsKeywords(editing.triggerType) && (
            <Field
              label="Palavras-chave (separadas por vírgula)"
              value={editing.keywords ?? ''}
              onChange={(keywords) => setEditing({ ...editing, keywords })}
            />
          )}
          <label className="block text-sm font-medium text-ink">
            Onde responder
            <select
              className="tap-target mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-base"
              value={editing.actionType}
              onChange={(e) => setEditing({ ...editing, actionType: e.target.value })}
            >
              {actionOptionsForTrigger(editing.triggerType).map((k) => (
                <option key={k} value={k}>
                  {actionLabels[k]}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-sm font-normal text-slate-500">
              {actionDescriptions[editing.actionType]}
            </span>
          </label>
          <button
            type="button"
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-ink"
            onClick={() => setAdvanced((v) => !v)}
          >
            Configurações avançadas (prioridade e publicação)
            <ChevronDown className={`h-5 w-5 shrink-0 transition ${advanced ? 'rotate-180' : ''}`} />
          </button>
          {advanced && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <AdvancedAutomationFields editing={editing} setEditing={setEditing} />
            </div>
          )}
          <div className="flex gap-3">
            <button type="button" onClick={() => void save()} className="tap-target flex-1 rounded-xl bg-brand py-3 font-semibold text-white">
              Salvar
            </button>
            <button type="button" onClick={() => setEditing(null)} className="tap-target rounded-xl border px-5">
              Cancelar
            </button>
          </div>
        </section>
      )}

      <div className="grid gap-4">
        {items.map((item) => {
          const active = item.status === 'ACTIVE';
          return (
          <article
            key={item.id}
            className={`rounded-card border p-4 shadow-card transition-colors md:p-5 ${
              active
                ? 'border-success/25 bg-white'
                : 'border-slate-200 bg-slate-100/90 opacity-[0.92]'
            }`}
          >
            <div className="flex gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  active ? 'bg-brand/10 text-brand' : 'bg-slate-200/80 text-slate-400'
                }`}
              >
                <Bot className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-lg font-semibold ${active ? 'text-ink' : 'text-slate-500'}`}
                      >
                        {item.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          active
                            ? 'bg-success/15 text-success'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {active ? 'Ligada' : 'Desligada'}
                      </span>
                    </div>
                    <p className={`text-sm ${active ? 'text-slate-600' : 'text-slate-400'}`}>
                      {triggerLabels[item.triggerType]}
                    </p>
                    <p className={`mt-1 text-sm ${active ? 'text-slate-600' : 'text-slate-400'}`}>
                      {triggerDescriptions[item.triggerType]}
                      {' · '}
                      {actionLabels[item.actionType] ?? item.actionType}
                    </p>
                  </div>
                  <Switch
                    label={active ? 'Ativa' : 'Inativa'}
                    checked={active}
                    onChange={(on) => void toggle(item.id, on)}
                  />
                </div>
                <p
                  className={`mt-3 line-clamp-2 text-base ${active ? 'text-ink' : 'text-slate-500'}`}
                >
                  {item.responseText}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="text-sm font-semibold text-brand"
                    onClick={() => {
                      setEditing(item);
                      setAdvanced(false);
                    }}
                  >
                    Editar mensagem
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-sm text-red-600"
                    onClick={() => void remove(item.id, item.name)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          </article>
          );
        })}
      </div>
    </div>
  );
}

function AdvancedAutomationFields({
  editing,
  setEditing,
}: {
  editing: Automation;
  setEditing: (v: Automation) => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Field
        label="Prioridade (número menor vence primeiro)"
        value={String(editing.priority)}
        onChange={(v) => setEditing({ ...editing, priority: Number(v) || 100 })}
      />
      <Field
        label="Só nesta publicação (ID opcional)"
        value={editing.mediaId ?? ''}
        onChange={(mediaId) => setEditing({ ...editing, mediaId: mediaId || null })}
      />
      <p className="text-sm text-slate-600 md:col-span-2">
        Deixe o ID da publicação vazio para valer em qualquer post. Você também pode vincular pela
        tela Publicações.
      </p>
    </div>
  );
}

function actionOptionsForTrigger(triggerType: string): string[] {
  const isComment =
    triggerType.startsWith('COMMENT') || triggerType === 'PRIVATE_REPLY_COMMENT';
  if (isComment) {
    return ['REPLY_COMMENT', 'PRIVATE_REPLY_COMMENT', 'SEND_DM'];
  }
  return ['SEND_DM'];
}

function isCommentTrigger(triggerType: string) {
  return triggerType.startsWith('COMMENT') || triggerType === 'PRIVATE_REPLY_COMMENT';
}

function needsKeywords(triggerType: string) {
  return triggerType === 'DM_KEYWORD' || triggerType === 'COMMENT_KEYWORD';
}

function Field({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      <input
        className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-base placeholder:text-slate-400"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}