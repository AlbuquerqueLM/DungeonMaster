/* ============================================================================
   DungeonMaster — DashboardWidget (Passo 08/50)
   Widget reutilizável para exibição de métricas de telemetria no dashboard.
   ============================================================================ */

import { Card, CardHeader } from '@shared/components/ui';
import { Badge } from '@shared/components/ui';

interface DashboardWidgetProps {
  title: string;
  value: string | number;
  label?: string;
  icon?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
}

export function DashboardWidget({
  title,
  value,
  label,
  icon,
  trend,
  trendValue,
}: DashboardWidgetProps) {
  const trendIcon = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '';

  const showBadge = trend && trendValue;
  const badge = showBadge ? (
    <Badge variant={trend === 'up' ? 'emerald' : 'crimson'}>
      {trendIcon} {trendValue}
    </Badge>
  ) : null;

  return (
    <Card>
      <CardHeader
        title={title}
        subtitle={label ?? ''}
        icon={icon ? <span className="dm-text-lg">{icon}</span> : null}
        actions={badge}
      />
      <div className="mt-2 flex items-baseline gap-2">
        <span className="dm-font-display dm-text-2xl dm-text-primary font-bold">{value}</span>
        {label && <span className="dm-text-sm dm-text-muted">{label}</span>}
      </div>
    </Card>
  );
}
