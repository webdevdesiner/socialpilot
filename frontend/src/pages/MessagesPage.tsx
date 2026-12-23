import { useEffect, useState } from 'react';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { api } from '../lib/api';
import { formatSaoPaulo } from '../lib/format';

type Conversation = {
  id: string;
  displayName?: string;
  participantUsername?: string | null;
  lastMessageAt?: string | null;
  automationPaused: boolean;
  needsHuman: boolean;
  lastMessage?: {
    text?: string | null;
    direction?: string;
    source?: string;
    dryRun?: boolean;
    sentAt?: string;
  } | null;
};

export function MessagesPage() {
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [thread, setThread] = useState<
    Array<{ id: string; text?: string | null; direction: string; source: string; dryRun: boolean; sentAt: string }>
  >([]);

  useEffect(() => {
    void api
      .conversations()
      .then((res: { local: Conversation[] }) => setItems(res.local ?? []))
      .catch((e) => setError(e instanceof Error ? e.message : 'Erro'))
      .finally(() => setLoading(false));
  }, []);

  async function openConversation(id: string) {
    setSelected(id);
    const res = (await api.conversationMessages(id)) as {
      local: Array<{ id: string; text?: string | null; direction: string; source: string; dryRun: boolean; sentAt: string }>;
    };
    setThread(res.local ?? []);
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-[28px]">Mensagens</h1>
        <p className="mt-1 text-base text-slate-600">
          Conversas gravadas pelo servidor quando alguém interage com seu Instagram.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section
          className={`card-surface overflow-hidden p-0 ${selected ? 'hidden md:block' : ''}`}
        >
          {loading && <p className="p-4 text-sm text-slate-500">Carregando…</p>}
          {error && <p className="p-4 text-sm text-red-600">{error}</p>}
          {!loading && items.length === 0 && (
            <div className="p-8 text-center">
              <MessageCircle className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-base text-slate-600">
                Nenhuma conversa ainda. Envie um Direct de teste para sua conta profissional.
              </p>
            </div>
          )}
          <ul>
            {items.map((c) => {
              const last = c.lastMessage;
              const outbound = last?.direction === 'OUTBOUND';
              const auto = last?.source === 'AUTOMATION';
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => void openConversation(c.id)}
                    className={`flex w-full gap-3 border-b border-slate-100 px-4 py-4 text-left hover:bg-slate-50 ${
                      selected === c.id ? 'bg-brand/5' : ''
                    }`}
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-lg font-semibold text-white">
                      {(c.displayName ?? c.participantUsername ?? '?').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-semibold text-ink">
                          {c.displayName ?? c.participantUsername ?? 'Contato'}
                        </p>
                        <span className="shrink-0 text-xs text-slate-500">
                          {formatSaoPaulo(c.lastMessageAt ?? last?.sentAt)}
                        </span>
                      </div>
                      <p className="truncate text-sm text-slate-600">{last?.text ?? '—'}</p>
                      <motionBadges outbound={outbound} auto={auto} paused={c.automationPaused} human={c.needsHuman} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          className={`card-surface flex min-h-[320px] flex-col ${!selected ? 'hidden md:flex' : ''}`}
        >
          {!selected && (
            <p className="m-auto max-w-xs text-center text-base text-slate-500">
              Selecione uma conversa para ver o histórico local.
            </p>
          )}
          {selected && (
            <>
              <button
                type="button"
                className="tap-target mb-3 flex items-center gap-2 text-sm font-semibold text-brand md:hidden"
                onClick={() => {
                  setSelected(null);
                  setThread([]);
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </button>
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
              {thread.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[85%] rounded-2xl px-4 py-2 text-base ${
                    m.direction === 'OUTBOUND'
                      ? 'ml-auto bg-brand text-white'
                      : 'bg-slate-100 text-ink'
                  }`}
                >
                  <p>{m.text}</p>
                  <p className={`mt-1 text-xs ${m.direction === 'OUTBOUND' ? 'text-white/80' : 'text-slate-500'}`}>
                    {m.source === 'AUTOMATION' ? 'Automático' : m.source === 'MANUAL' ? 'Humano' : 'Recebido'}
                    {m.dryRun ? ' · simulação' : ''} · {formatSaoPaulo(m.sentAt)}
                  </p>
                </div>
              ))}
              {thread.length === 0 && <p className="text-sm text-slate-500">Sem mensagens nesta conversa.</p>}
            </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function motionBadges({
  outbound,
  auto,
  paused,
  human,
}: {
  outbound?: boolean;
  auto?: boolean;
  paused: boolean;
  human: boolean;
}) {
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {auto && outbound && (
        <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs text-brand-dark">Automático</span>
      )}
      {human && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Atendimento humano</span>
      )}
      {paused && (
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Pausado</span>
      )}
    </div>
  );
}