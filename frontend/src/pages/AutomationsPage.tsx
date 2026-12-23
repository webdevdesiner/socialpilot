import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';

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

const triggerLabels: Record<string, string> = {
  DM_RECEIVED: 'Direct recebido',
  COMMENT_RECEIVED: 'Comentário recebido',
  DM_KEYWORD: 'Palavra-chave no Direct',
  COMMENT_KEYWORD: 'Palavra-chave em comentário',
  FIRST_DM_ELIGIBLE: 'Primeira mensagem no Direct',
  PRIVATE_REPLY_COMMENT: 'Resposta privada a comentário',
};

export function AutomationsPage() {
  const [items, setItems] = useState<Automation[]>([]);
  const [editing, setEditing] = useState<Automation | null>(null);

  async function load() {
    setItems((await api.automations()) as Automation[]);
  }

  useEffect(() => {
    void load();
  }, []);

  async function save() {
    if (!editing) return;
    await api.saveAutomation(editing.id || null, editing);
    setEditing(null);
    await load();
  }

  return (
    <div className="space-y-6">
      <motionTitle
        onNew={() =>
          setEditing({
            id: '',
            name: 'Nova automação',
            triggerType: 'DM_KEYWORD',
            keywords: '',
            responseText: '',
            actionType: 'SEND_DM',
            priority: 100,
            status: 'INACTIVE',
          })
        }
      />

      {editing && (
        <Card title={editing.id ? 'Editar regra' : 'Nova regra'}>
          <AutomationForm value={editing} onChange={setEditing} onSave={() => void save()} onCancel={() => setEditing(null)} />
        </Card>
      )}

      <Card title="Regras cadastradas">
        <p className="mb-3 text-xs text-amber-700">
          Todas as regras modelo iniciam desativadas. Ative apenas após validar em simulação.
        </p>
        <div className="space-y-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-100 p-3"
            >
              <div>
                <h3 className="font-semibold text-slate-800">{item.name}</h3>
                <p className="text-xs text-slate-500">
                  {triggerLabels[item.triggerType] ?? item.triggerType} · prioridade {item.priority}
                </p>
                <p className="mt-1 text-sm text-slate-700 line-clamp-2">{item.responseText}</p>
              </div>
              <div className="flex gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    item.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.status === 'ACTIVE' ? 'Ativa' : 'Inativa'}
                </span>
                <button type="button" className="text-sm text-brand" onClick={() => setEditing(item)}>
                  Editar
                </button>
                <button
                  type="button"
                  className="text-red-600"
                  onClick={() => void api.deleteAutomation(item.id).then(load)}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </Card>
    </div>
  );
}

function motionTitle({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">Automações</h1>
        <p className="text-sm text-slate-500">Regras baseadas em gatilhos documentados pela Meta</p>
      </div>
      <button
        type="button"
        onClick={onNew}
        className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white"
      >
        <Plus className="h-4 w-4" /> Nova regra
      </button>
    </div>
  );
}

function AutomationForm({
  value,
  onChange,
  onSave,
  onCancel,
}: {
  value: Automation;
  onChange: (v: Automation) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="Nome" value={value.name} onChange={(name) => onChange({ ...value, name })} />
      <label className="text-sm">
        Gatilho
        <select
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={value.triggerType}
          onChange={(e) => onChange({ ...value, triggerType: e.target.value })}
        >
          {Object.entries(triggerLabels).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Field
        label="Palavras-chave (vírgula)"
        value={value.keywords ?? ''}
        onChange={(keywords) => onChange({ ...value, keywords })}
      />
      <Field
        label="ID mídia (opcional)"
        value={value.mediaId ?? ''}
        onChange={(mediaId) => onChange({ ...value, mediaId })}
      />
      <label className="text-sm md:col-span-2">
        Resposta
        <textarea
          className="mt-1 w-full rounded-lg border px-3 py-2"
          rows={3}
          value={value.responseText}
          onChange={(e) => onChange({ ...value, responseText: e.target.value })}
        />
      </label>
      <label className="text-sm">
        Ação
        <select
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={value.actionType}
          onChange={(e) => onChange({ ...value, actionType: e.target.value })}
        >
          <option value="SEND_DM">Enviar Direct</option>
          <option value="REPLY_COMMENT">Responder comentário</option>
          <option value="PRIVATE_REPLY_COMMENT">Resposta privada</option>
        </select>
      </label>
      <label className="text-sm">
        Prioridade
        <input
          type="number"
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={value.priority}
          onChange={(e) => onChange({ ...value, priority: Number(e.target.value) })}
        />
      </label>
      <label className="text-sm">
        Status
        <select
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={value.status}
          onChange={(e) => onChange({ ...value, status: e.target.value })}
        >
          <option value="INACTIVE">Inativa</option>
          <option value="ACTIVE">Ativa</option>
        </select>
      </label>
      <div className="flex gap-2 md:col-span-2">
        <button type="button" onClick={onSave} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">
          Salvar
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border px-4 py-2 text-sm">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="text-sm">
      {label}
      <input
        className="mt-1 w-full rounded-lg border px-3 py-2"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}