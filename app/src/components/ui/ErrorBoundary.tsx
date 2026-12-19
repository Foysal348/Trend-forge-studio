"use client";

import React, { Component, type ErrorInfo, type ReactNode } from "react";

export interface HostErrorBannerProps {
  error: string | Error | null;
  statusCode?: number | null;
  title?: string;
  hasCachedData?: boolean;
  onRetry?: () => void;
  onUseCached?: () => void;
  onDismiss?: () => void;
}

interface ClassifiedError {
  badge: string;
  headline: string;
  detail: string;
  tone: "amber" | "red";
}

function classifyError(
  error: string | Error,
  statusCode?: number | null
): ClassifiedError {
  const rawMessage = typeof error === "string" ? error : error.message || "Unexpected error";
  const lower = rawMessage.toLowerCase();

  if (statusCode === 402 || lower.includes("402") || lower.includes("insufficient") || lower.includes("credit") || lower.includes("balance")) {
    return {
      badge: "HTTP 402 · Wallet Balance",
      headline: "Insufficient Monid credits for this live call",
      detail:
        "Top up your Monid wallet or switch to cached snapshot data to continue exploring without interruption.",
      tone: "amber",
    };
  }

  if (statusCode === 429 || lower.includes("429") || lower.includes("rate limit") || lower.includes("too many requests")) {
    return {
      badge: "HTTP 429 · Rate Limited",
      headline: "Upstream rate limit reached",
      detail:
        "Wait a few seconds before retrying, or load cached results immediately. You were billed $0 for rate-limited calls.",
      tone: "amber",
    };
  }

  if (
    (statusCode !== null && statusCode !== undefined && statusCode >= 500) ||
    lower.includes("500") ||
    lower.includes("502") ||
    lower.includes("503") ||
    lower.includes("504") ||
    lower.includes("provider_error") ||
    lower.includes("timeout")
  ) {
    return {
      badge: statusCode ? `HTTP ${statusCode} · Provider Error` : "Provider Error",
      headline: "Upstream data provider returned an error",
      detail:
        "You were billed $0 for failed Monid calls. Retry the request or fall back to cached data.",
      tone: "red",
    };
  }

  if (
    lower.includes("parse") ||
    lower.includes("json") ||
    lower.includes("syntax") ||
    lower.includes("schema") ||
    lower.includes("openui")
  ) {
    return {
      badge: "Parse Guard · State Preserved",
      headline: "Response formatting error intercepted",
      detail:
        "Your last valid UI state has been preserved so nothing was lost. Retry to regenerate cleanly.",
      tone: "amber",
    };
  }

  return {
    badge: statusCode ? `HTTP ${statusCode}` : "Runtime Error",
    headline: "Something went wrong while rendering this panel",
    detail: rawMessage,
    tone: "red",
  };
}

/**
 * Host-side error banner (guards openui#1955, #1978, #514) that persists
 * independently of stream end and provides Retry + Use Cached Data actions.
 */
export function HostErrorBanner({
  error,
  statusCode = null,
  title,
  hasCachedData = true,
  onRetry,
  onUseCached,
  onDismiss,
}: HostErrorBannerProps) {
  if (!error) return null;

  const showCachedButton = Boolean(onUseCached) && hasCachedData;

  const rawMessage = typeof error === "string" ? error : error.message;
  const info = classifyError(error, statusCode);
  const accentColor =
    info.tone === "amber"
      ? "var(--tf-amber, #f59e0b)"
      : "var(--tf-red, #f43f5e)";
  const bg =
    info.tone === "amber"
      ? "rgba(245, 158, 11, 0.1)"
      : "rgba(244, 63, 94, 0.1)";
  const border =
    info.tone === "amber"
      ? "rgba(245, 158, 11, 0.38)"
      : "rgba(244, 63, 94, 0.38)";

  return (
    <div
      role="alert"
      className="tf-host-error-banner"
      style={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: "12px",
        padding: "14px 16px",
        color: "var(--tf-text, #f1f5f9)",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: "999px",
              background: "rgba(11, 15, 23, 0.55)",
              color: accentColor,
              border: `1px solid ${border}`,
            }}
          >
            {info.badge}
          </span>
          <strong style={{ fontSize: "14px", color: "var(--tf-text, #f1f5f9)" }}>
            {title || info.headline}
          </strong>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error banner"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--tf-muted, #94a3b8)",
              fontSize: "12px",
              cursor: "pointer",
              padding: "2px 6px",
            }}
          >
            Dismiss
          </button>
        )}
      </div>

      <p
        style={{
          margin: 0,
          fontSize: "13px",
          lineHeight: 1.5,
          color: "var(--tf-text, #f1f5f9)",
          opacity: 0.9,
        }}
      >
        {info.detail}
      </p>

      {rawMessage && rawMessage !== info.detail && (
        <details style={{ fontSize: "11px", color: "var(--tf-muted, #94a3b8)" }}>
          <summary style={{ cursor: "pointer" }}>Technical details</summary>
          <code
            style={{
              display: "block",
              marginTop: "6px",
              padding: "8px",
              borderRadius: "6px",
              background: "rgba(11, 15, 23, 0.7)",
              wordBreak: "break-word",
            }}
          >
            {rawMessage}
          </code>
        </details>
      )}

      {(onRetry || showCachedButton) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              aria-label="Retry failed operation"
              style={{
                padding: "7px 14px",
                borderRadius: "8px",
                border: "1px solid rgba(99, 102, 241, 0.5)",
                background: "var(--tf-accent, #6366f1)",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Retry
            </button>
          )}
          {showCachedButton && onUseCached && (
            <button
              type="button"
              onClick={onUseCached}
              aria-label="Use cached data instead"
              style={{
                padding: "7px 14px",
                borderRadius: "8px",
                border: "1px solid rgba(6, 182, 212, 0.45)",
                background: "rgba(6, 182, 212, 0.14)",
                color: "var(--tf-cyan, #06b6d4)",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Use Cached Data
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  hasCachedData?: boolean;
  onRetry?: () => void;
  onUseCached?: () => void;
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  private lastValidChildren: ReactNode = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { error: null };
    this.lastValidChildren = props.children;
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (this.props.onError) {
      this.props.onError(error, info);
    }
  }

  handleRetry = (): void => {
    this.setState({ error: null });
    if (this.props.onRetry) {
      this.props.onRetry();
    }
  };

  handleUseCached = (): void => {
    this.setState({ error: null });
    if (this.props.onUseCached) {
      this.props.onUseCached();
    }
  };

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div
          className="tf-error-boundary-fallback"
          style={{ display: "flex", flexDirection: "column", gap: "12px" }}
        >
          <HostErrorBanner
            error={this.state.error}
            title={
              this.props.fallbackTitle ||
              "Panel render error — last valid state protected"
            }
            hasCachedData={this.props.hasCachedData}
            onRetry={this.handleRetry}
            onUseCached={
              this.props.onUseCached ? this.handleUseCached : undefined
            }
          />
        </div>
      );
    }

    this.lastValidChildren = this.props.children;
    return this.lastValidChildren;
  }
}

export default ErrorBoundary;
