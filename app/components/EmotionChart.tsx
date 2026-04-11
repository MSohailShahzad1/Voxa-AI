"use client";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { TrendingUp, TrendingDown } from "lucide-react";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

interface EmotionChartProps {
  data: Array<{ confidence: number; nervousness: number; timestamp: number }>;
  isActive: boolean;
}

export default function EmotionChart({ data, isActive }: EmotionChartProps) {
  const latest = data[data.length - 1];
  const currentConfidence = latest?.confidence ?? 0;
  const currentNervousness = latest?.nervousness ?? 0;

  const chartData = {
    labels: data.map((_, i) => `${i * 0.5}s`),
    datasets: [
      {
        label: "Confidence",
        data: data.map((d) => d.confidence * 100),
        borderColor: "rgb(34, 197, 94)",
        backgroundColor: "rgba(34, 197, 94, 0.1)",
        tension: 0.4,
        fill: true,
        pointRadius: 2,
      },
      {
        label: "Nervousness",
        data: data.map((d) => d.nervousness * 100),
        borderColor: "rgb(239, 68, 68)",
        backgroundColor: "rgba(239, 68, 68, 0.1)",
        tension: 0.4,
        fill: true,
        pointRadius: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: "#9CA3AF",
        },
      },
      tooltip: {
        mode: "index" as const,
        intersect: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        grid: {
          color: "#374151",
        },
        ticks: {
          color: "#9CA3AF",
          callback: (value: string | number) => `${value}%`,
        },
      },
      x: {
        grid: {
          color: "#374151",
        },
        ticks: {
          color: "#9CA3AF",
          maxTicksLimit: 10,
        },
      },
    },
  };

  if (!isActive) {
    return (
      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 h-full">
        <h3 className="text-lg font-semibold mb-3">Emotion Analysis</h3>
        <div className="h-48 flex items-center justify-center">
          <p className="text-gray-500">Start interview to see analysis</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 h-full">
      <h3 className="text-lg font-semibold mb-3">Emotion Analysis</h3>

      {/* Current Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-green-900/30 border border-green-700 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <span className="text-sm text-gray-400">Confidence</span>
          </div>
          <p className="text-2xl font-bold text-green-400">
            {Math.round(currentConfidence * 100)}%
          </p>
        </div>

        <div className="bg-red-900/30 border border-red-700 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="w-4 h-4 text-red-400" />
            <span className="text-sm text-gray-400">Nervousness</span>
          </div>
          <p className="text-2xl font-bold text-red-400">
            {Math.round(currentNervousness * 100)}%
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="h-48">
        {data.length > 0 ? (
          <Line data={chartData} options={options} />
        ) : (
          <div className="h-full flex items-center justify-center">
            <p className="text-gray-500">Detecting emotions...</p>
          </div>
        )}
      </div>
    </div>
  );
}
