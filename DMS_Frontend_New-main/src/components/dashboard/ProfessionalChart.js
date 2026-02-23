import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Dot } from 'recharts';

/**
 * Professional Dual-Axis Line Chart Component
 * Features: Smooth curves, gradients, animated dots, modern design
 */
export const ProfessionalDualLineChart = ({ data, fromDate, toDate }) => {
    // Custom dot component with pulse animation
    const CustomDot = (props) => {
        const { cx, cy, fill } = props;
        return (
            <g>
                <circle cx={cx} cy={cy} r="3" fill={fill} stroke="#fff" strokeWidth="2">
                    <animate
                        attributeName="r"
                        from="3"
                        to="5"
                        dur="1.5s"
                        begin="0s"
                        repeatCount="indefinite"
                    />
                    <animate
                        attributeName="opacity"
                        from="1"
                        to="0.6"
                        dur="1.5s"
                        begin="0s"
                        repeatCount="indefinite"
                    />
                </circle>
            </g>
        );
    };

    // Custom tooltip with enhanced styling
    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div className="custom-tooltip" style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.98)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(229, 231, 235, 0.6)',
                    borderRadius: '12px',
                    padding: '14px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -5px rgba(0, 0, 0, 0.04)'
                }}>
                    <p style={{
                        fontWeight: '600',
                        marginBottom: '8px',
                        color: '#111827',
                        fontSize: '14px',
                        borderBottom: '1px solid #e5e7eb',
                        paddingBottom: '6px'
                    }}>
                        {label}
                    </p>
                    {payload.map((entry, index) => (
                        <p key={index} style={{
                            margin: '6px 0',
                            fontSize: '13px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}>
                            <span style={{
                                width: '12px',
                                height: '12px',
                                borderRadius: '50%',
                                backgroundColor: entry.color,
                                display: 'inline-block',
                                boxShadow: `0 0 0 2px ${entry.color}20`
                            }}/>
                            <span style={{ color: '#6b7280', fontWeight: '500' }}>
                                {entry.name}:
                            </span>
                            <span style={{ color: '#111827', fontWeight: '600' }}>
                                {entry.name.includes('Size') 
                                    ? `${entry.value.toFixed(2)} MB` 
                                    : entry.value.toLocaleString()}
                            </span>
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <ResponsiveContainer width="100%" height={320}>
            <LineChart
                data={data}
                margin={{ top: 25, right: 35, left: 25, bottom: 20 }}
            >
                {/* Enhanced Gradient Definitions */}
                <defs>
                    {/* Documents Line Gradient */}
                    <linearGradient id="docsGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#818cf8" stopOpacity={1} />
                        <stop offset="50%" stopColor="#6366f1" stopOpacity={1} />
                        <stop offset="100%" stopColor="#4f46e5" stopOpacity={1} />
                    </linearGradient>
                    
                    {/* Size Line Gradient */}
                    <linearGradient id="sizeGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#fbbf24" stopOpacity={1} />
                        <stop offset="50%" stopColor="#f59e0b" stopOpacity={1} />
                        <stop offset="100%" stopColor="#ea580c" stopOpacity={1} />
                    </linearGradient>

                    {/* Shadow Filters */}
                    <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur in="SourceAlpha" stdDeviation="3"/>
                        <feOffset dx="0" dy="2" result="offsetblur"/>
                        <feFlood floodColor="#000000" floodOpacity="0.1"/>
                        <feComposite in2="offsetblur" operator="in"/>
                        <feMerge>
                            <feMergeNode/>
                            <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                    </filter>
                </defs>

                {/* Enhanced Grid */}
                <CartesianGrid 
                    strokeDasharray="8 4" 
                    stroke="#e5e7eb" 
                    strokeOpacity={0.4}
                    vertical={false}
                />

                {/* X Axis with enhanced styling */}
                <XAxis
                    dataKey="month"
                    stroke="#9ca3af"
                    tick={{ 
                        fill: '#6b7280', 
                        fontSize: '12px', 
                        fontWeight: '500'
                    }}
                    tickLine={false}
                    axisLine={{ 
                        stroke: '#e5e7eb', 
                        strokeWidth: 1.5 
                    }}
                    dy={10}
                />

                {/* Left Y Axis (Documents) */}
                <YAxis
                    yAxisId="left"
                    stroke="#6366f1"
                    tick={{ 
                        fill: '#6b7280', 
                        fontSize: '11px', 
                        fontWeight: '500'
                    }}
                    label={{
                        value: 'Documents',
                        angle: -90,
                        position: 'insideLeft',
                        style: { 
                            fill: '#6366f1', 
                            fontWeight: '700', 
                            fontSize: '13px',
                            textAnchor: 'middle'
                        }
                    }}
                    tickLine={false}
                    axisLine={{ 
                        stroke: '#6366f1', 
                        strokeWidth: 2,
                        strokeOpacity: 0.3
                    }}
                    domain={[0, 'dataMax + 50']}
                />

                {/* Right Y Axis (File Size) */}
                <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#f59e0b"
                    tick={{ 
                        fill: '#6b7280', 
                        fontSize: '11px', 
                        fontWeight: '500'
                    }}
                    label={{
                        value: 'Size (MB)',
                        angle: 90,
                        position: 'insideRight',
                        style: { 
                            fill: '#f59e0b', 
                            fontWeight: '700', 
                            fontSize: '13px',
                            textAnchor: 'middle'
                        }
                    }}
                    tickLine={false}
                    axisLine={{ 
                        stroke: '#f59e0b', 
                        strokeWidth: 2,
                        strokeOpacity: 0.3
                    }}
                    domain={[0, 'dataMax + 10']}
                />

                {/* Enhanced Tooltip */}
                <Tooltip
                    content={<CustomTooltip />}
                    cursor={{
                        stroke: 'rgba(99, 102, 241, 0.1)',
                        strokeWidth: 2,
                        fill: 'rgba(99, 102, 241, 0.02)'
                    }}
                />

                {/* Enhanced Legend */}
                <Legend
                    wrapperStyle={{ 
                        paddingTop: '20px',
                        display: 'flex',
                        justifyContent: 'center'
                    }}
                    iconType="line"
                    iconSize={18}
                    formatter={(value) => (
                        <span style={{ 
                            color: '#374151', 
                            fontSize: '13px', 
                            fontWeight: '600',
                            letterSpacing: '0.3px'
                        }}>
                            {value}
                        </span>
                    )}
                />

                {/* Documents Line - Primary */}
                <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="docs"
                    stroke="url(#docsGradient)"
                    strokeWidth={3.5}
                    strokeLinecap="round"
                    filter="url(#shadow)"
                    dot={{
                        fill: '#fff',
                        stroke: '#6366f1',
                        strokeWidth: 2,
                        r: 4
                    }}
                    activeDot={{
                        r: 6,
                        fill: '#6366f1',
                        stroke: '#fff',
                        strokeWidth: 2,
                        filter: 'drop-shadow(0 0 8px rgba(99, 102, 241, 0.4))'
                    }}
                    name="Documents"
                    animationDuration={1500}
                    animationBegin={0}
                />

                {/* File Size Line - Secondary */}
                <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="sizeMB"
                    stroke="url(#sizeGradient)"
                    strokeWidth={3.5}
                    strokeLinecap="round"
                    strokeDasharray="8 3"
                    filter="url(#shadow)"
                    dot={{
                        fill: '#fff',
                        stroke: '#f59e0b',
                        strokeWidth: 2,
                        r: 4
                    }}
                    activeDot={{
                        r: 6,
                        fill: '#f59e0b',
                        stroke: '#fff',
                        strokeWidth: 2,
                        filter: 'drop-shadow(0 0 8px rgba(245, 158, 11, 0.4))'
                    }}
                    name="File Size (MB)"
                    animationDuration={1500}
                    animationBegin={300}
                />
            </LineChart>
        </ResponsiveContainer>
    );
};

// Alternative: Sleek Minimalist Version
export const MinimalistDualLineChart = ({ data }) => {
    return (
        <ResponsiveContainer width="100%" height={300}>
            <LineChart
                data={data}
                margin={{ top: 15, right: 30, left: 20, bottom: 15 }}
            >
                <CartesianGrid 
                    strokeDasharray="0" 
                    stroke="#f3f4f6" 
                    vertical={false}
                />
                
                <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ 
                        fill: '#9ca3af', 
                        fontSize: 11 
                    }}
                />
                
                <YAxis
                    yAxisId="left"
                    axisLine={false}
                    tickLine={false}
                    tick={{ 
                        fill: '#9ca3af', 
                        fontSize: 11 
                    }}
                />
                
                <YAxis
                    yAxisId="right"
                    orientation="right"
                    axisLine={false}
                    tickLine={false}
                    tick={{ 
                        fill: '#9ca3af', 
                        fontSize: 11 
                    }}
                />
                
                <Tooltip
                    contentStyle={{
                        border: 'none',
                        borderRadius: '8px',
                        boxShadow: '0 4px 14px 0 rgba(0,0,0,0.1)'
                    }}
                />
                
                <Line
                    yAxisId="left"
                    type="natural"
                    dataKey="docs"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                />
                
                <Line
                    yAxisId="right"
                    type="natural"
                    dataKey="sizeMB"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                />
            </LineChart>
        </ResponsiveContainer>
    );
};

export default ProfessionalDualLineChart;
