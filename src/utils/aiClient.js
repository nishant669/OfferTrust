import { sanitizeText } from './sanitize';

/**
 * Call an optional session-configured AI provider (OpenAI-compatible, Gemini, or Adaption)
 * with redacted metadata only and an 8-second abort timeout.
 *
 * @param {object} params
 * @param {object} params.parsed - Extracted non-PII offer metadata.
 * @param {object} params.aiConfig - Session-only provider configuration.
 * @returns {Promise<{mode: string, summary: string}|null>} Live AI summary or null to trigger deterministic fallback.
 */
export async function callLiveAIProvider({ parsed, aiConfig }) {
  const apiKey = typeof aiConfig?.apiKey === 'string' ? aiConfig.apiKey.trim() : '';
  if (!apiKey) return null;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const hrDomain = parsed.hrEmail?.includes('@') ? parsed.hrEmail.split('@')[1] : 'none';
    const redactedPrompt = `Analyze this recruitment offer metadata for anomalies (no PII): Company=${parsed.company}, Role=${parsed.role}, TotalCTC=${parsed.totalCtc}, Fixed=${parsed.fixedPay}, Variable=${parsed.variablePay}, HRDomain=${hrDomain}, HasSignature=${parsed.hasSignature}. Return JSON {"summary": string}.`;

    let response;
    if (aiConfig.provider === 'gemini') {
      const model = aiConfig.model || 'gemini-2.0-flash';
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: redactedPrompt }] }]
          })
        }
      );
    } else {
      const endpoint =
        aiConfig.provider === 'adaption' && aiConfig.endpoint
          ? aiConfig.endpoint
          : aiConfig.endpoint || 'https://api.openai.com/v1/chat/completions';
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: aiConfig.model || 'gpt-4o-mini',
          messages: [{ role: 'user', content: redactedPrompt }],
          temperature: 0.1
        })
      });
    }

    if (!response.ok) return null;
    const json = await response.json();
    const candidateText =
      json?.choices?.[0]?.message?.content ||
      json?.candidates?.[0]?.content?.parts?.[0]?.text ||
      json?.summary ||
      '';

    if (!candidateText) return null;
    return {
      mode: `Live AI (${aiConfig.provider || 'openai'}) + Deterministic Guardrails`,
      summary: sanitizeText(candidateText, 360)
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
