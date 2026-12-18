import { statusColor } from '../../utils/orderUtils';

export const StatusBadge = ({ status }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColor(status)}`}>{status}</span>
);
