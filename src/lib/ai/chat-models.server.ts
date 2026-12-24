/**
 * Appel des modèles de langage pour l'aperçu IA (serveur uniquement).
 *
 * Plusieurs modèles Groq sont essayés dans l'ordre : le quota se compte par modèle, et un modèle peut
 * être retiré ou en panne. Celui qui vient de refuser est mis de côté le temps indiqué par Groq.
 */
import Groq from 'groq-sdk';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** `quota` : tous les modèles sont épuisés pour l'instant. `unavailable` : aucun ne répond. */
export class AiUnavailableError extends Error {
  constructor(
    readonly code: 'quota' | 'unavailable',
    readonly retryAfterSeconds?: number
  ) {
    super(code);
  }
}

type FailureReason = 'quota' | 'failure';

const DEFAULT_MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
const TIMEOUT_MS = 8_000;
const MAX_ANSWER_MS = 30_000;
/** Longueur réservée par réponse. Groq la déduit d'un quota par minute (1 000 pour qwen) : rester court. */
const MAX_TOKENS = 400;
/** Les modèles gpt-oss « réfléchissent » avant de répondre, sur la même réserve. */
const MAX_TOKENS_WITH_REASONING = 900;
const FAILURE_PAUSE_SECONDS = 60;
/** Modèle inconnu ou retiré : inutile de réessayer à chaque question. */
const MISSING_MODEL_PAUSE_SECONDS = 3600;

const pausedModels = new Map<string, { until: number; reason: FailureReason }>();

function getModels(): string[] {
  return [...new Set([process.env.GROQ_MODEL?.trim(), ...DEFAULT_MODELS])].filter((model): model is string => !!model);
}

function getRetryAfterSeconds(error: InstanceType<typeof Groq.APIError>): number {
  const seconds = Number(error.headers?.get('retry-after'));
  return Number.isFinite(seconds) && seconds > 0 ? seconds : FAILURE_PAUSE_SECONDS;
}

function pauseModel(model: string, error: unknown): void {
  let reason: FailureReason = 'failure';
  let seconds = FAILURE_PAUSE_SECONDS;
  if (error instanceof Groq.APIError) {
    if (error.status === 429) {
      reason = 'quota';
      seconds = getRetryAfterSeconds(error);
    } else if (error.status === 404 || error.status === 400) {
      seconds = MISSING_MODEL_PAUSE_SECONDS;
    }
  }
  pausedModels.set(model, { until: Date.now() + seconds * 1000, reason });
  console.warn(`[IA] ${model} mis de côté ${Math.round(seconds)} s :`, error instanceof Error ? error.message : error);
}

/** Morceaux de texte d'un modèle. Rien n'est renvoyé tant que le premier mot n'est pas arrivé. */
async function startStream(groq: Groq, model: string, messages: ChatMessage[]): Promise<AsyncGenerator<string>> {
  const reasons = model.startsWith('openai/gpt-oss');
  const stream = await groq.chat.completions.create(
    {
      model,
      messages,
      max_tokens: reasons ? MAX_TOKENS_WITH_REASONING : MAX_TOKENS,
      temperature: 0.3,
      stream: true,
      ...(reasons ? { reasoning_effort: 'low' as const } : {}),
    },
    { signal: AbortSignal.timeout(MAX_ANSWER_MS) }
  );
  const chunks = stream[Symbol.asyncIterator]();

  const nextText = async (): Promise<string | null> => {
    for (;;) {
      const { value, done } = await chunks.next();
      if (done) return null;
      const text = value.choices[0]?.delta?.content;
      if (text) return text;
    }
  };

  const first = await nextText();
  if (first === null) throw new Error('réponse vide');
  return (async function* () {
    try {
      for (let text: string | null = first; text !== null; text = await nextText()) yield text;
    } finally {
      stream.controller.abort(); // visiteur parti : inutile de laisser le modèle continuer
    }
  })();
}

/** Réponse du premier modèle disponible, morceau par morceau. */
export async function streamChat(messages: ChatMessage[]): Promise<AsyncGenerator<string>> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    console.error('[IA] GROQ_API_KEY absente');
    throw new AiUnavailableError('unavailable');
  }
  const groq = new Groq({
    apiKey,
    timeout: TIMEOUT_MS,
    maxRetries: 0,
    ...(process.env.GROQ_BASE_URL ? { baseURL: process.env.GROQ_BASE_URL } : {}),
  });

  const models = getModels();
  for (const model of models) {
    if ((pausedModels.get(model)?.until ?? 0) > Date.now()) continue;
    try {
      const stream = await startStream(groq, model, messages);
      pausedModels.delete(model);
      return stream;
    } catch (error) {
      pauseModel(model, error);
    }
  }

  const quotaEnds = models
    .map((model) => pausedModels.get(model))
    .filter((pause) => pause?.reason === 'quota')
    .map((pause) => pause!.until);
  if (quotaEnds.length > 0) {
    throw new AiUnavailableError('quota', Math.max(1, Math.ceil((Math.min(...quotaEnds) - Date.now()) / 1000)));
  }
  throw new AiUnavailableError('unavailable');
}
