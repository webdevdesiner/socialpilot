import { useEffect, useState } from 'react';
import { ExternalLink, Link2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatSaoPaulo } from '../lib/format';

type MediaItem = {
  id: string;
  caption?: string;
  media_type?: string;
  permalink?: string;
  timestamp?: string;
  thumbnail_url?: string;
  media_url?: string;
};

export function PostsPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [comments, setComments] = useState<Array<{ id?: string; text?: string; username?: string }>>([]);
  const [automations, setAutomations] = useState<Array<{ id: string; name: string; mediaId?: string | null }>>([]);

  useEffect(() => {
    void api
      .media()
      .then((res: { items: MediaItem[]; error?: string }) => {
        setItems(res.items);
        setError(res.error ?? '');
      })
      .catch((e) => setError(e.message));
    void api.automations().then((r) => setAutomations(r as typeof automations));
  }, []);

  async function openPost(post: MediaItem) {
    setSelected(post);
    const res = (await api.mediaComments(post.id)) as { items: typeof comments };
    setComments(res.items ?? []);
  }

  async function linkRule(automationId: string, mediaId: string) {
    type Rule = {
      id: string;
      name: string;
      triggerType: string;
      keywords?: string | null;
      responseText: string;
      actionType: string;
      priority: number;
      status: string;
    };
    const full = (await api.automations()) as Rule[];
    const rule = full.find((a) => a.id === automationId);
    if (!rule) return;
    await api.saveAutomation(automationId, {
      name: rule.name,
      triggerType: rule.triggerType,
      keywords: rule.keywords,
      mediaId,
      responseText: rule.responseText,
      actionType: rule.actionType,
      priority: rule.priority,
      status: rule.status,
    });
    alert('Automação vinculada a esta publicação.');
  }

  function thumb(item: MediaItem) {
    return item.thumbnail_url ?? item.media_url;
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-[28px]">Publicações</h1>
        <p className="mt-1 text-base text-slate-600">Galeria real do seu perfil conectado.</p>
      </header>

      {error && <p className="text-sm text-amber-700">{error}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => void openPost(post)}
            className="group overflow-hidden rounded-card border border-slate-200 bg-white text-left shadow-card"
          >
            <div className="relative aspect-square bg-slate-100">
              {thumb(post) ? (
                <img src={thumb(post)} alt="" className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <span className="flex h-full items-center justify-center text-sm text-slate-400">
                  Sem miniatura
                </span>
              )}
              <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
                {post.media_type ?? 'Mídia'}
              </span>
            </div>
            <p className="line-clamp-2 p-3 text-sm text-ink">{post.caption ?? 'Sem legenda'}</p>
          </button>
        ))}
      </div>

      {selected && (
        <section className="card-surface">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <PostDetailHeader selected={selected} />
            {selected.permalink && (
              <a
                href={selected.permalink}
                target="_blank"
                rel="noreferrer"
                className="tap-target inline-flex items-center gap-2 text-sm font-semibold text-brand"
              >
                <ExternalLink className="h-4 w-4" />
                Abrir no Instagram
              </a>
            )}
          </div>
          <h3 className="mt-6 mb-2 font-semibold text-ink">Comentários</h3>
          <ul className="space-y-2 text-sm text-slate-700">
            {comments.map((c) => (
              <li key={String(c.id)}>
                <strong>@{c.username}</strong> {c.text}
              </li>
            ))}
            {comments.length === 0 && <li className="text-slate-500">Nenhum comentário carregado.</li>}
          </ul>
          <div className="mt-6">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
              <Link2 className="h-4 w-4 text-brand" />
              Vincular automação a esta publicação
            </p>
            <div className="flex flex-wrap gap-2">
              {automations
                .filter((a) => a.name)
                .map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm hover:border-brand hover:text-brand"
                    onClick={() => void linkRule(a.id, selected.id)}
                  >
                    {a.name}
                  </button>
                ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function PostDetailHeader({ selected }: { selected: MediaItem }) {
  return (
    <div>
      <p className="text-sm text-slate-500">{formatSaoPaulo(selected.timestamp)}</p>
      <p className="mt-2 text-base text-ink">{selected.caption ?? 'Sem legenda'}</p>
    </div>
  );
}