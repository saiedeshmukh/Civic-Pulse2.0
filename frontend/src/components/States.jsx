import { Inbox, AlertCircle } from "lucide-react";
import OrbitalLogoLoader from "./OrbitalLogoLoader";

export function LoadingState({ label = "Loading..." }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <OrbitalLogoLoader size="lg" speed={1.7} active showText={false} />
      <p>{label}</p>
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", message = "", action = null }) {
  return (
    <div className="state-box">
      <Inbox size={28} />
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function ErrorBanner({ message, onRetry = null }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert">
      <AlertCircle size={17} />
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="alert-action" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function SuccessBanner({ message }) {
  if (!message) return null;
  return (
    <div className="alert alert-success" role="status">
      <span>{message}</span>
    </div>
  );
}
