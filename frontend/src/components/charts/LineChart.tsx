import styles from './LineChart.module.css';

interface DataPoint {
  label: string;
  value: number;
}

interface LineChartProps {
  data: DataPoint[];
  height?: number;
  color?: string;
  showGrid?: boolean;
}

export function LineChart({
  data,
  height = 200,
  color = 'var(--accent-primary)',
  showGrid = true,
}: LineChartProps) {
  if (!data.length) {
    return <div className={styles.empty}>Нет данных для отображения</div>;
  }

  const maxValue = Math.max(...data.map((d) => d.value));
  const minValue = Math.min(...data.map((d) => d.value));
  const range = maxValue - minValue || 1;

  const width = 100;
  const padding = 10;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const points = data
    .map((point, index) => {
      const x = padding + (index / (data.length - 1)) * chartWidth;
      const y =
        padding + chartHeight - ((point.value - minValue) / range) * chartHeight;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className={styles.container}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={styles.svg}
        preserveAspectRatio="none"
      >
        {showGrid && (
          <g className={styles.grid}>
            {[0, 25, 50, 75, 100].map((y) => (
              <line
                key={y}
                x1={padding}
                y1={padding + (y / 100) * chartHeight}
                x2={width - padding}
                y2={padding + (y / 100) * chartHeight}
                stroke="var(--border-subtle)"
                strokeWidth="0.5"
              />
            ))}
          </g>
        )}

        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <polyline
          points={`${padding},${height - padding} ${points} ${width - padding},${height - padding}`}
          fill={color}
          fillOpacity="0.1"
        />
      </svg>

      <div className={styles.labels}>
        {data.map((point, index) => (
          <span key={index} className={styles.label}>
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
}
