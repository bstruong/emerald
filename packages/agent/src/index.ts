export type ProviderId = "anthropic" | "openai" | "stub";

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
 * Claude and GPT adapters implement this; domain code selects by config only.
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

export function createProvider(provider: ProviderId): FrontierProvider {
  switch (provider) {
    case "stub":
      return new StubFrontierProvider();
    case "anthropic":
    case "openai":
      throw new Error(
        `Provider adapter not implemented yet: ${provider}. Use stub in Phase 0.`,
      );
    default: {
      const _exhaustive: never = provider;
      throw new Error(`Unknown provider: ${String(_exhaustive)}`);
    }
  }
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
