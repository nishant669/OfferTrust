import { useEffect, useRef, useState } from 'react';
import { Cpu, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * Session-only AI Settings modal for optional OpenAI-compatible / Gemini / Adaption
 * inference with automatic deterministic OCR & Fraud Engine fallback.
 */
export function AISettingsModal({ isOpen, onClose }) {
  const { aiConfig, setAiConfig, showToast } = useApp();
  const [provider, setProvider] = useState(aiConfig.provider || 'openai');
  const [apiKey, setApiKey] = useState(aiConfig.apiKey || '');
  const [endpoint, setEndpoint] = useState(aiConfig.endpoint || '');
  const [model, setModel] = useState(aiConfig.model || '');
  const selectRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    selectRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    setAiConfig({
      provider,
      apiKey: apiKey.trim(),
      endpoint: endpoint.trim(),
      model: model.trim()
    });
    showToast(
      apiKey.trim()
        ? `Session-only ${provider.toUpperCase()} AI key enabled (memory only).`
        : 'AI Settings set to Deterministic OCR & Fraud Risk Engine.',
      'info'
    );
    onClose();
  };

  const handleClear = () => {
    setApiKey('');
    setEndpoint('');
    setModel('');
    setAiConfig({ provider: 'openai', apiKey: '', endpoint: '', model: '' });
    showToast('Session AI key cleared. Running Deterministic Engine.', 'info');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-settings-title"
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-50 p-2 text-forest-800">
              <Cpu className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="ai-settings-title" className="text-lg font-bold text-slate-900">
                AI Analysis Settings
              </h2>
              <p className="text-xs text-slate-500">
                Optional session-only key with automatic deterministic fallback
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Settings modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>
            Keys are kept strictly in React session memory—never persisted to localStorage or
            source code. Leave blank to use VeriOffer&apos;s fast deterministic OCR &amp; Fraud Risk
            Engine.
          </span>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="ai-provider" className="block text-xs font-semibold text-slate-700">
              AI Provider Adapter
            </label>
            <select
              ref={selectRef}
              id="ai-provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="openai">OpenAI-Compatible Chat Completions</option>
              <option value="gemini">Google Gemini API</option>
              <option value="adaption">Adaption AI Custom Endpoint</option>
            </select>
          </div>

          <div>
            <label htmlFor="ai-key" className="block text-xs font-semibold text-slate-700">
              Session API Key (Optional)
            </label>
            <input
              id="ai-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Leave empty for deterministic fallback"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ai-model" className="block text-xs font-semibold text-slate-700">
                Model Name (Optional)
              </label>
              <input
                id="ai-model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="ai-endpoint" className="block text-xs font-semibold text-slate-700">
                Custom Endpoint (Optional)
              </label>
              <input
                id="ai-endpoint"
                type="url"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="https://api.openai.com/v1/chat/completions"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClear}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear Key &amp; Use Fallback
            </button>
            <button
              type="submit"
              className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
            >
              Save Session Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
