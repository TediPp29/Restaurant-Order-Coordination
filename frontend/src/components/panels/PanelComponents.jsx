import { ITEM_STATUS_LABELS, ORDER_STATUS_LABELS } from '../../utils/demoOrderWorkflow.js';

export function PanelIntro({ eyebrow, title, description, children }) {
  return (
    <div>
      <header className="restora-panel-page-header">
        <span className="restora-panel-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      {children}
    </div>
  );
}

export function OrderStatusBadge({ status, item = false }) {
  const label = item ? ITEM_STATUS_LABELS[status] : ORDER_STATUS_LABELS[status];
  return (
    <span className={`restora-workflow-status restora-workflow-status--${status}`}>
      {label ?? status}
    </span>
  );
}
