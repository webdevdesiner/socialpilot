import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { formatSaoPaulo } from '../lib/format';

type Row = {
  id: string;
  eventType: string;
  result: string;
  status: string;
  dryRun: boolean;
  errorMessage?: string | null;
  createdAt: string;
  automation?: { name: string };
};

export function HistoryPage() {
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    void api.history().then((r) => setRows(r as Row[]));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Histórico</h1>
        <p className="text-sm text-slate-500">Execuções com distinção entre simulação e envio real</p>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="py-2">Data (SP)</th>
                <th>Tipo</th>
                <th>Regra</th>
                <th>Resultado</th>
                <th>Erro</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-slate-100">
                  <td className="py-2">{formatSaoPaulo(row.createdAt)}</td>
                  <td>{row.eventType}</td>
                  <td>{row.automation?.name ?? '—'}</td>
                  <td>
                    {row.result}
                    {row.dryRun ? ' · simulação' : ' · real'}
                  </td>
                  <td className="max-w-xs truncate text-red-700">{row.errorMessage ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}