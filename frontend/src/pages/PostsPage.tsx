import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { formatSaoPaulo } from '../lib/format';

type MediaItem = {
  id: string;
  caption?: string;
  media_type?: string;
  permalink?: string;
  timestamp?: string;
};

export function PostsPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [error, setError] = useState('');
  const [comments, setComments] = useState<Record<string, unknown[]>>({});

  useEffect(() => {
    void api
      .media()
      .then((res: { items: MediaItem[]; error?: string }) => {
        setItems(res.items);
        setError(res.error ?? '');
      })
      .catch((e) => setError(e.message));
  }, []);

  async function loadComments(id: string) {
    const res = await fetch(`/api/media/${id}/comments`, { credentials: 'include' });
    const json = (await res.json()) as { items: unknown[] };
    setComments((c) => ({ ...c, [id]: json.items }));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Publicações</h1>
        <p className="text-sm text-slate-500">Mídia real do perfil · vincule regras por ID</p>
      </div>

      {error && <p className="text-sm text-amber-700">{error}</p>}

      <div className="grid gap-4">
        {items.map((post) => (
          <Card key={post.id} title={post.media_type ?? 'Mídia'}>
            <p className="text-xs text-slate-500">ID: {post.id}</p>
            <p className="mt-2 text-sm text-slate-700">{post.caption ?? 'Sem legenda'}</p>
            <p className="mt-1 text-xs text-slate-400">{formatSaoPaulo(post.timestamp)}</p>
            {post.permalink && (
              <a href={post.permalink} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-brand">
                Ver no Instagram
              </a>
            )}
            <button
              type="button"
              className="mt-3 text-sm font-medium text-brand"
              onClick={() => void loadComments(post.id)}
            >
              Carregar comentários
            </button>
            {comments[post.id] && (
              <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                {(comments[post.id] as Array<{ text?: string; username?: string }>).map((c) => (
                  <li key={String((c as { id?: string }).id)}>
                    @{c.username}: {c.text}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
        {items.length === 0 && !error && <p className="text-slate-500">Nenhuma publicação retornada.</p>}
      </div>
    </div>
  );
}