const labels = {
  idle: 'Няма активни абонаменти',
  connecting: 'Свързване със SignalR…',
  connected: 'В реално време',
  reconnecting: 'Възстановяване на връзката…',
  fallback: 'Периодично обновяване',
};

export default function LiveConnectionStatus({ status }) {
  return (
    <span className={`restora-live-status restora-live-status--${status}`} role="status"
      title={status === 'fallback' || status === 'reconnecting' ? 'REST проверка на всеки 10 секунди' : undefined}>
      <span className="restora-live-dot" aria-hidden="true" />
      {labels[status] ?? labels.idle}
    </span>
  );
}
