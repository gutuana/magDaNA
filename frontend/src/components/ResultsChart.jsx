import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { SERIES_COLORS, buildChart } from '../experiments.js'
import { useDarkMode } from '../useDarkMode.js'

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      <span className="chart-tooltip-title">{label}% redundancy</span>
      {payload.map((item) => (
        <span key={item.dataKey} className="chart-tooltip-row">
          <span className="chart-swatch" style={{ background: item.color }} />
          {item.dataKey}: <strong>{item.value}%</strong>
        </span>
      ))}
    </div>
  )
}

function ResultsChart({ rows }) {
  const dark = useDarkMode()
  const colors = SERIES_COLORS[dark ? 'dark' : 'light']
  const grid = dark ? '#2e303a' : '#e5e4e7'
  const axis = dark ? '#9ca3af' : '#6b6375'
  const surface = dark ? '#16171d' : '#ffffff'
  const { labels, points } = buildChart(rows)

  return (
    <figure className="results-chart">
      <figcaption className="chart-title">Decode success rate by redundancy</figcaption>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={points} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid stroke={grid} vertical={false} />
          <XAxis
            dataKey="redundancy"
            type="number"
            domain={['dataMin', 'dataMax']}
            ticks={points.map((p) => p.redundancy)}
            unit="%"
            stroke={axis}
            tickLine={false}
            fontSize={13}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            unit="%"
            stroke={axis}
            tickLine={false}
            axisLine={false}
            width={48}
            fontSize={13}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: axis, strokeDasharray: '4 4' }} />
          <Legend wrapperStyle={{ fontSize: 13, paddingTop: 8 }} />
          {labels.map((label, i) => (
            <Line
              key={label}
              dataKey={label}
              name={label}
              type="linear"
              stroke={colors[i % colors.length]}
              strokeWidth={2}
              dot={{ r: 4, strokeWidth: 2, fill: surface }}
              activeDot={{ r: 6, stroke: surface, strokeWidth: 2 }}
              connectNulls
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </figure>
  )
}

export default ResultsChart
