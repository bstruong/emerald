export type ProviderId = "anthropic" | "openai" | "google" | "xai" | "stub";

/** Hosted vendors: Claude, GPT, Gemini, Grok. */
export const HOSTED_PROVIDER_IDS = ["anthropic", "openai", "google", "xai"] as const;
export type HostedProviderId = (typeof HOSTED_PROVIDER_IDS)[number];

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type StructuredOutputRequest = {
  model: string;
  messages: ChatMessage[];
  /** JSON Schema shape for structured output (Alpha graders use the same schemas later). */
  schemaName: string;
  schema: Record<string, unknown>;
};

export type StructuredOutputResponse = {
  provider: ProviderId;
  model: string;
  data: unknown;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
};

/**
 * Hosted frontier provider interface.
 * Claude, GPT, Gemini, and Grok adapters implement this; domain code selects by config only.
 */
export interface FrontierProvider {
  readonly provider: ProviderId;
  structuredOutput(
    request: StructuredOutputRequest,
  ): Promise<StructuredOutputResponse>;
}

/** Phase 0 stub provider for compile/test without network. */
export class StubFrontierProvider implements FrontierProvider {
  readonly provider: ProviderId = "stub";

  async structuredOutput(
    request: StructuredOutputRequest,
  ): Promise<StructuredOutputResponse> {
    return {
      provider: this.provider,
      model: request.model,
      data: {},
      promptTokens: 0,
      completionTokens: 0,
      latencyMs: 0,
    };
  }
}

/**
 * Scripted/fake adapter for CI: no network, no API keys.
 * anthropic=Claude, openai=GPT, google=Gemini, xai=Grok.
 */
export class FakeFrontierProvider implements FrontierProvider {
  constructor(readonly provider: HostedProviderId) {}

  async structuredOutput(
    request: StructuredOutputRequest,
  ): Promise<StructuredOutputResponse> {
    return {
      provider: this.provider,
      model: request.model,
      data: {},
      promptTokens: 0,
      completionTokens: 0,
      latencyMs: 0,
    };
  }
}

export function isHostedProviderId(id: string): id is HostedProviderId {
  return (HOSTED_PROVIDER_IDS as readonly string[]).includes(id);
}

/** Fake/scripted by default (CI, no live keys). Live adapters land later behind the same interface. */
export function createProvider(provider: ProviderId): FrontierProvider {
  if (provider === "stub") return new StubFrontierProvider();
  if (isHostedProviderId(provider)) return new FakeFrontierProvider(provider);
  const _exhaustive: never = provider;
  throw new Error(`Unknown provider: ${String(_exhaustive)}`);
}

export {
  hostedToolList,
  TIER1_TOOL_NAMES,
  TIER2_TOOL_NAMES,
} from "./tools.js";

export type { InferenceMetric, InferenceMetricStore, RunSummary } from "./metrics.js";
export {
  createMemoryMetricStore,
  metricFromResponse,
  summarizeRun,
  writeRunArtifacts,
} from "./metrics.js";
export { structuredOutputWithMetrics } from "./instrumented.js";

export {
  runExtractLoop,
  ScriptedFrontierProvider,
} from "./extract-loop.js";
export type {
  RedactedDocument,
  ExtractedDocument,
} from "./extract-loop.js";

export {
  citationIsValid, filterCitedFlags, ReviewFlagSchema, ReviewFlagsPayloadSchema, reviewWithProvider,
} from "./review.js";
export type {
  ProviderReviewResult, ReviewFieldRow, ReviewFlag, ReviewFlagKind, ReviewReturnSummary,
} from "./review.js";
export { aggregateProviderFlags, runSecondOpinionReview } from "./aggregate.js";
export type { AggregatedFlag, AggregateReviewResult } from "./aggregate.js";
