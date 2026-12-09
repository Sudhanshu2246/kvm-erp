import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface LineSeriesItem {
  dataKey: string;
  name: string;
  color?: string;
}

export interface LineChartCardProps {
  title: string;
  subtitle?: string;
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: LineSeriesItem[];
  height?: number;
}

export function LineChartCard({
  title,
  subtitle,
  data,
  xKey,
  series,
  height = 280,
}: LineChartCardProps) {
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
          <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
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
              <Line
                key={s.dataKey}
                type="monotone"
                dataKey={s.dataKey}
                name={s.name}
                stroke={s.color || (idx === 0 ? '#2f6b4f' : '#a8843c')}
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#faf7f1', strokeWidth: 2 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
