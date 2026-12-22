/* ============================================================================
   DungeonMaster — Estudio de Retrato / Token (TokenForge) (Passo 15/50)
   ============================================================================ */

import { useCallback, useState } from 'react';
import { uploadSheetPortrait, uploadSheetToken } from '../ipc';
import { Button, Select } from '@shared/components/ui';

export interface TokenForgeModalProps {
  sheetId: string;
  onClose: () => void;
  onUploaded: () => void;
}

type MediaKind = 'portrait' | 'token';

export function TokenForgeModal({ sheetId, onClose, onUploaded }: TokenForgeModalProps) {
  const [kind, setKind] = useState<MediaKind>('portrait');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [crop, setCrop] = useState<{ x: number; y: number; width: number; height: number } | null>(
    null
  );
  const [uploading, setUploading] = useState(false);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }, []);

  const handleUpload = useCallback(async () => {
    if (!file) return;
    setUploading(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const bytes = Array.from(new Uint8Array(arrayBuffer));
      if (kind === 'portrait') {
        await uploadSheetPortrait({
          sheet_id: sheetId,
          image_bytes: bytes,
          ...(crop ? { crop } : {}),
        });
      } else {
        await uploadSheetToken({ sheet_id: sheetId, token_bytes: bytes });
      }
      onUploaded();
      onClose();
    } catch (err) {
      window.alert(`Erro ao enviar: ${err instanceof Error ? err.message : err}`);
    } finally {
      setUploading(false);
    }
  }, [file, kind, sheetId, crop, onClose, onUploaded]);

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <label className="dm-block dm-text-xs dm-text-muted">Tipo de mídia</label>
        <Select value={kind} onChange={(e) => setKind(e.target.value as MediaKind)}>
          <option value="portrait">Retrato do Personagem</option>
          <option value="token">Token de Batalha</option>
        </Select>
      </div>

      <div className="space-y-2">
        <label className="dm-block dm-text-xs dm-text-muted">Imagem</label>
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="dm-block text-primary bg-interactive w-full rounded-md border px-3 py-2 text-xs focus:outline-none"
        />
        {preview && (
          <div className="flex items-center gap-3">
            <img
              src={preview}
              alt="Preview"
              className="border-subtle h-24 w-24 rounded border object-cover"
            />
            <span className="text-muted text-xs">{file?.name}</span>
          </div>
        )}
      </div>

      {kind === 'portrait' && (
        <div className="space-y-2">
          <label className="dm-block dm-text-xs dm-text-muted">Recorte (opcional)</label>
          <div className="grid gap-2 sm:grid-cols-4">
            {['x', 'y', 'width', 'height'].map((key) => (
              <div key={key} className="flex flex-col gap-1">
                <label className="text-muted text-[10px]">{key}</label>
                <input
                  type="number"
                  min="0"
                  value={crop?.[key as keyof typeof crop] ?? ''}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setCrop((c) => {
                      const prev = c ?? { x: 0, y: 0, width: 0, height: 0 };
                      const base = Number.isFinite(v) ? v : prev[key as keyof typeof prev];
                      return { ...prev, [key]: base };
                    });
                  }}
                  className="bg-interactive text-primary w-full rounded-md border px-3 py-2 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-4">
        <Button variant="outline" size="sm" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          variant="primary-gold"
          size="sm"
          disabled={!file || uploading}
          onClick={handleUpload}
        >
          {uploading ? 'Enviando...' : kind === 'portrait' ? 'Enviar Retrato' : 'Enviar Token'}
        </Button>
      </div>
    </div>
  );
}
