import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface BarSeriesItem {
  dataKey: string;
  name: string;
  color?: string;
}

export interface BarChartCardProps {
  title: string;
  subtitle?: string;
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: BarSeriesItem[];
  height?: number;
}

export function BarChartCard({
  title,
  subtitle,
  data,
  xKey,
  series,
  height = 280,
}: BarChartCardProps) {
  return (
    <div className="sk-card">
      <div className="mb-4">
        <h3 className="font-heading text-lg font-semibold text-[var(--ink)] [text-shadow:0_1px_0_#fff]">
          {title}
        </h3>
        {subtitle && <p className="text-xs text-[var(--muted)]">{subtitle}</p>}
      </div>
      <div className="graph-paper" style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="rgba(80,70,60,0.18)" />
            <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#8a8174' }} />
            <YAxis tick={{ fontSize: 11, fill: '#8a8174' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#faf7f1',
                borderColor: '#dcd3c4',
                borderRadius: 12,
                color: '#2a2520',
              }}
            />
            {series.map((s, idx) => (
              <Bar
                key={s.dataKey}
                dataKey={s.dataKey}
                name={s.name}
                fill={s.color || (idx === 0 ? '#2f6b4f' : '#c7a45c')}
                radius={[6, 6, 0, 0]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
