// OpenTelemetry stub for the Cloudflare demo build. Langfuse tracing is off in
// the demo, so the tracer provider and context manager are never used; keeping
// the real packages out of the Worker saves startup CPU.

const ROOT_CONTEXT = {
  setValue() {
    return this;
  },
  getValue() {
    return undefined;
  },
  deleteValue() {
    return this;
  },
};

export const context = {
  active: () => ROOT_CONTEXT,
  with: <T>(_ctx: unknown, fn: () => T): T => fn(),
  bind: <T>(_ctx: unknown, fn: T): T => fn,
  setValue: () => ROOT_CONTEXT,
  getValue: () => undefined,
  deleteValue: () => ROOT_CONTEXT,
  setGlobalContextManager: () => true,
  disable: () => {},
};

export function createContextKey(description: string): symbol {
  return Symbol(description);
}

export class AsyncLocalStorageContextManager {
  enable() {
    return this;
  }
  disable() {
    return this;
  }
}

export class BasicTracerProvider {
  constructor(_options?: unknown) {}
  addSpanProcessor() {}
  register() {}
  getTracer() {
    return {
      startSpan: () => ({
        end() {},
        setAttribute() {},
        setAttributes() {},
        addEvent() {},
        recordException() {},
        setStatus() {},
        updateName() {},
        isRecording: () => false,
        spanContext: () => ({ traceId: "", spanId: "", traceFlags: 0 }),
      }),
      startActiveSpan: <T>(_name: string, fn: (span: unknown) => T): T =>
        fn({
          end() {},
          setAttribute() {},
          setAttributes() {},
          addEvent() {},
          recordException() {},
          setStatus() {},
          updateName() {},
          isRecording: () => false,
          spanContext: () => ({ traceId: "", spanId: "", traceFlags: 0 }),
        }),
    };
  }
  forceFlush() {
    return Promise.resolve();
  }
  shutdown() {
    return Promise.resolve();
  }
}
