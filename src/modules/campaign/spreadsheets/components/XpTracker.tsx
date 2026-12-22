/* ============================================================================
   DungeonMaster — Controle de XP / Evolucao (Passo 15/50)
   ============================================================================ */

import { useState } from 'react';
import type { CharacterSheet, AppendEvolutionLogResponse } from '../types';
import { Badge, Button, Input, NumberStepper } from '@shared/components/ui';

interface XpTrackerProps {
  sheet: CharacterSheet;
  onAppend: (input: {
    sheet_id: string;
    session_name: string;
    reason: string;
    xp_delta: number;
    new_level?: number;
  }) => Promise<AppendEvolutionLogResponse>;
}

export function XpTracker({ sheet, onAppend }: XpTrackerProps) {
  const xpLog = parseXpLog(sheet.xp_log_json);
  const xpTotal = xpLog.reduce((acc, e) => acc + e.xp_delta, 0);
  const [session, setSession] = useState('');
  const [reason, setReason] = useState('');
  const [xpDelta, setXpDelta] = useState(0);
  const [newLevel, setNewLevel] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAppend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onAppend({
        sheet_id: sheet.id,
        session_name: session,
        reason,
        xp_delta: xpDelta,
        ...(newLevel ? { new_level: newLevel } : {}),
      });
      setSession('');
      setReason('');
      setXpDelta(0);
      setNewLevel(null);
    } catch (err) {
      window.alert(`Erro ao registrar XP: ${err instanceof Error ? err.message : err}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-3">
          <div className="dm-text-xs dm-text-muted">XP Total</div>
          <div className="dm-font-display dm-text-xl dm-text-primary">{xpTotal}</div>
        </div>
        <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-3">
          <div className="dm-text-xs dm-text-muted">Nivel</div>
          <div className="dm-font-display dm-text-xl dm-text-primary">
            {sheet.xp_log_json ? newLevelDisplay(sheet) : '-'}
          </div>
        </div>
        <div className="dm-bg-elevated dm-border-subtle rounded-lg border p-3">
          <div className="dm-text-xs dm-text-muted">Entradas no Log</div>
          <div className="dm-font-display dm-text-xl dm-text-primary">{xpLog.length}</div>
        </div>
        <div className="dm-bg-elevated dm-border-subtle flex items-end rounded-lg border p-3">
          <Badge variant={xpTotal >= 0 ? 'slate' : 'crimson'} className="dm-text-xs">
            {xpTotal >= 0 ? 'Positivo' : 'Negativo'}
          </Badge>
        </div>
      </div>

      <div className="border-subtle bg-elevated/30 rounded-lg border p-4">
        <div className="dm-font-display dm-text-sm dm-text-primary mb-3">
          Registrar Entrada de Evolucao
        </div>
        <form onSubmit={handleAppend} className="grid items-end gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <label className="dm-text-[10px] text-muted">Sessao</label>
            <Input
              value={session}
              onChange={(e) => setSession(e.target.value)}
              placeholder="ex: Sessao 01"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="dm-text-[10px] text-muted">Motivo</label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="ex: Derrotou o dragao"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="dm-text-[10px] text-muted">Delta XP</label>
            <NumberStepper value={xpDelta} onChange={(v) => setXpDelta(v)} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="dm-text-[10px] text-muted">Nivel</label>
            <Input
              type="number"
              value={newLevel === null ? '' : String(newLevel)}
              onChange={(e) => setNewLevel(e.target.value ? Number(e.target.value) : null)}
              placeholder="opcional"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="dm-text-[10px] text-muted">&nbsp;</label>
            <Button
              variant="primary-gold"
              size="sm"
              type="submit"
              disabled={submitting || !session.trim()}
            >
              {submitting ? 'Registrando...' : 'Registrar XP'}
            </Button>
          </div>
        </form>
      </div>

      <div className="border-subtle bg-elevated/30 rounded-lg border p-4">
        <div className="dm-font-display dm-text-sm dm-text-primary mb-2">Historico de XP</div>
        {xpLog.length === 0 ? (
          <div className="dm-text-xs dm-text-muted">Nenhuma entrada registrada.</div>
        ) : (
          <div className="space-y-2">
            {xpLog
              .slice()
              .reverse()
              .map((e, i) => (
                <div
                  key={i}
                  className="dm-border-subtle/50 flex items-center justify-between border-b py-2 text-sm last:border-0"
                >
                  <div>
                    <div className="dm-text-primary">{e.session_name}</div>
                    <div className="dm-text-xs dm-text-muted">{e.reason}</div>
                  </div>
                  <div className="dm-text-right">
                    <div
                      className={`dm-font-mono ${e.xp_delta >= 0 ? 'dm-text-emerald' : 'dm-text-crimson'}`}
                    >
                      {e.xp_delta >= 0 ? '+' : ''}
                      {e.xp_delta} XP
                    </div>
                    <div className="dm-text-[10px] text-muted">{e.recorded_at}</div>
                    {e.new_level != null && (
                      <span className="dm-text-[10px] dm-text-muted ml-2">Nivel {e.new_level}</span>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

function parseXpLog(json: string) {
  try {
    const arr = JSON.parse(json);
    if (!Array.isArray(arr)) return [];
    return arr.map((entry) => {
      const e = entry as Record<string, unknown>;
      return {
        session_name: String(e.session_name ?? ''),
        reason: String(e.reason ?? ''),
        xp_delta: Number(e.xp_delta ?? 0),
        new_level: typeof e.new_level === 'number' ? e.new_level : null,
        recorded_at: String(e.recorded_at ?? ''),
      };
    });
  } catch {
    return [];
  }
}

function newLevelDisplay(sheet: CharacterSheet) {
  const log = parseXpLog(sheet.xp_log_json);
  const last = log[log.length - 1];
  return last && last.new_level != null ? String(last.new_level) : '-';
}
