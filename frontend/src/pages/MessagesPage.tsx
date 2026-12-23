import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { formatSaoPaulo } from '../lib/format';

export function MessagesPage() {
  const [data, setData] = useState<{
    local: Array<{
      id: string;
      participantUsername?: string | null;
      automationPaused: boolean;
      needsHuman: boolean;
      lastMessageAt?: string | null;
      messages: Array<{ text?: string | null }>;
    }>;
    remoteError?: string;
  } | null>(null);

  useEffect(() => {
    void api.conversations().then((res) => setData(res as typeof data));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mensagens</h1>
        <p className="text-sm text-slate-500">Conversas elegíveis pela API · janela de mensagens respeitada</p>
      </div>

      <Card title="Conversas">
        {data?.remoteError && (
          <p className="mb-3 text-sm text-amber-700">API Meta: {data.remoteError}</p>
        )}
        <motionList conversations={data?.local ?? []} />
      </Card>
    </div>
  );
}

function motionList({
  conversations,
}: {
  conversations: Array<{
    id: string;
    participantUsername?: string | null;
    automationPaused: boolean;
    needsHuman: boolean;
    lastMessageAt?: string | null;
    messages: Array<{ text?: string | null }>;
  }>;
}) {
  if (conversations.length === 0) {
    return <p className="text-sm text-slate-500">Nenhuma conversa registrada localmente ainda.</p>;
  }

  return (
    <ul className="divide-y divide-slate-100">
      {conversations.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div>
            <p className="font-medium">{c.participantUsername ?? c.id}</p>
            <p className="text-sm text-slate-600 line-clamp-1">{c.messages[0]?.text ?? '—'}</p>
            <p className="text-xs text-slate-400">{formatSaoPaulo(c.lastMessageAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {c.needsHuman && <Badge tone="amber">Atendimento humano</Badge>}
            {c.automationPaused && <Badge tone="slate">Automação pausada</Badge>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Badge({ children, tone }: { children: React.ReactNode; tone: 'amber' | 'slate' }) {
  const cls =
    tone === 'amber' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600';
  return <span className={`rounded-full px-2 py-0.5 font-medium ${cls}`}>{children}</span>;
}