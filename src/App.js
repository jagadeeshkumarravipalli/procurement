import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Package,
  Clock,
  Users,
  Search,
  Zap,
  Edit2,
  Save,
  XCircle,
} from 'lucide-react';

import ChordDiagram from "./ChordGraph.js";
import { pharmacyData } from "./pharmacyData";


const App = () => {
  const [drawerProduct, setDrawerProduct] = useState(null);

  const [selectedView, setSelectedView] = useState('inventory');
  const [selectedFilter, setSelectedFilter] = useState('all');

  // Overview time-range is independent from other tabs
  const [overviewTimeRange, setOverviewTimeRange] = useState('7d'); // '7d', '1m', '3m', '1y'
  const [overviewHeatmapView, setOverviewHeatmapView] = useState('demand'); // reserved if you later want overview heatmaps

  const [heatmapView, setHeatmapView] = useState('demand');
  const [heatmapTimeRange, setHeatmapTimeRange] = useState('daily');
  const [journeyTimeRange, setJourneyTimeRange] = useState('daily');
  const [journeySelectedCategory, setJourneySelectedCategory] = useState('');
  const [journeySearchText, setJourneySearchText] = useState('');
  const [products, setProducts] = useState(pharmacyData.products);
  const [editingCell, setEditingCell] = useState(null);
  const [editValue, setEditValue] = useState('');

  // ====== Shared helpers ======

  // Unified color mapping for heatmaps - both demand and inventory use same scale
  const getHeatmapColor = (value) => {
    if (value >= 90) return '#dc2626'; // Red - Peak/Critical
    if (value >= 75) return '#ea580c'; // Orange - High/At Risk
    if (value >= 60) return '#f59e0b'; // Yellow - Medium/Adequate
    if (value >= 40) return '#84cc16'; // Lime - Moderate
    return '#22c55e'; // Green - Low/Safe
  };

  // Normalize inventory values to 0-100 scale for consistent color coding
  const normalizeInventoryValue = (value, maxValue = 150) => {
    return Math.min(100, (value / maxValue) * 100);
  };

  const HeatmapCell = ({ value, isInventory = false }) => {
    const displayValue = isInventory ? normalizeInventoryValue(value) : value;
    return (
      <div
        className="flex flex-col items-center justify-center p-3 rounded-lg"
        style={{ backgroundColor: getHeatmapColor(displayValue) }}
      >
        <span className="text-white font-bold text-lg">{Math.round(displayValue)}</span>
      </div>
    );
  };

  const getStatusColor = (status) => {
    const colors = {
      Surging: 'text-green-600 bg-green-50',
      Stable: 'text-blue-600 bg-blue-50',
      Declining: 'text-orange-600 bg-orange-50',
      Healthy: 'text-green-600 bg-green-50',
      Overstocked: 'text-orange-600 bg-orange-50',
      Critical: 'text-red-600 bg-red-50',
      'At Risk': 'text-yellow-600 bg-yellow-50',
      High: 'text-red-600 bg-red-50',
      Medium: 'text-yellow-600 bg-yellow-50',
      Low: 'text-green-600 bg-green-50',
    };
    return colors[status] || 'text-gray-600 bg-gray-50';
  };

  const startEditing = (productId, field, currentValue) => {
    setEditingCell({ productId, field });
    setEditValue(currentValue);
  };

  const saveEdit = (productId, field) => {
    if (editValue.trim()) {
      const updatedProducts = products.map((p) =>
        p.id === productId ? { ...p, [field]: editValue } : p
      );
      setProducts(updatedProducts);
    }
    setEditingCell(null);
    setEditValue('');
  };

  const cancelEdit = () => {
    setEditingCell(null);
    setEditValue('');
  };
  
  const openJourneyDrawer = (product) => {
  setDrawerProduct(product);
};

// Generate a meaningful consumption trend
const generateConsumptionTrend = (totalUsed, range) => {
  const points = {
    daily: 24,
    weekly: 7,
    monthly: 30,
    yearly: 12,
  }[range];

  const labels = {
    daily: [...Array(24)].map((_, i) => `${i}:00`),
    weekly: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
    monthly: [...Array(30)].map((_, i) => `Day ${i + 1}`),
    yearly: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
  }[range];

  // Distribute consumption realistically
  const distribution = {
    daily: [
      ...Array(6).fill(0.03),
      ...Array(4).fill(0.05),
      ...Array(6).fill(0.07),
      ...Array(6).fill(0.05),
      ...Array(2).fill(0.03)
    ],
    weekly: [0.12,0.12,0.14,0.14,0.16,0.18,0.14],
    monthly: Array(30).fill(1 / 30),
    yearly: [0.07,0.07,0.08,0.09,0.09,0.1,0.09,0.09,0.08,0.08,0.08,0.08]
  }[range];

  return labels.map((label, i) => ({
    label,
    value: Math.round(totalUsed * distribution[i % distribution.length])
  }));
};


  // ====== Overview-specific helpers ======

  const overviewRanges = {
    '7d': { label: 'Last 7 days', journeyKey: 'daily', multiplier: 7 },
    '1m': { label: 'Last 1 month', journeyKey: 'monthly', multiplier: 1 },
    '3m': { label: 'Last 3 months', journeyKey: 'monthly', multiplier: 3 },
    '1y': { label: 'Last 1 year', journeyKey: 'yearly', multiplier: 1 },
  };

  const currentOverviewConfig = overviewRanges[overviewTimeRange];

  const formatCompactCurrency = (value) => {
    if (!value || Number.isNaN(value)) return '$0';
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}k`;
    return `$${value.toFixed(0)}`;
  };

  const overviewMetrics = (() => {
    const { journeyKey, multiplier } = currentOverviewConfig;

    let totalStored = 0;
    let totalUsed = 0;
    let revenueAtRiskUnits = 0;
    let overstockCapitalUnits = 0;
    let riskyStored = 0;

    products.forEach((p) => {
      const j = p.journey[journeyKey];
      if (!j) return;
      const stored = j.stored * multiplier;
      const used = j.used * multiplier;

      totalStored += stored;
      totalUsed += used;

      const isCriticalInventory =
        p.inventoryStatus === 'Critical' || p.inventoryStatus === 'At Risk';
      const isHighExpiry = p.expiryRisk === 'High';

      // Revenue at risk ~ units used for SKUs that are critical / high-expiry
      if (isCriticalInventory || isHighExpiry) {
        revenueAtRiskUnits += used;
      }

      // Overstock capital ~ units stored for overstocked SKUs
      if (p.inventoryStatus === 'Overstocked') {
        overstockCapitalUnits += stored;
      }

      // Expiry risk ~ units stored with medium/high expiry risk
      if (p.expiryRisk === 'High' || p.expiryRisk === 'Medium') {
        riskyStored += stored;
      }
    });

    const expiryRiskPercent =
      totalStored > 0 ? (riskyStored / totalStored) * 100 : 0;

    const avgConfidence =
      products.reduce((sum, p) => sum + p.confidence, 0) / products.length;
    const baselineConfidence = 80;
    const rlhlImpact = avgConfidence - baselineConfidence;

    return {
      totalStored,
      totalUsed,
      revenueAtRiskUnits,
      overstockCapitalUnits,
      expiryRiskPercent,
      rlhlImpact,
    };
  })();

  const topCriticalSkus = (() => {
    const { journeyKey, multiplier } = currentOverviewConfig;

    const scored = products
      .map((p) => {
        const j = p.journey[journeyKey];
        if (!j) return null;
        const stored = j.stored * multiplier;

        const isCriticalInv = p.inventoryStatus === 'Critical';
        const isHighExpiry = p.expiryRisk === 'High';
        const isDemandSupplyGap =
          p.demandStatus === 'Surging' && p.currentStock < p.reorderPoint;

        if (!(isCriticalInv || isHighExpiry || isDemandSupplyGap)) return null;

        let tag = '';
        if (isCriticalInv) tag = 'Stock-out Risk';
        else if (isHighExpiry) tag = 'Expiry Risk';
        else tag = 'Demand > Supply';

        return {
          name: p.name,
          tag,
          value: stored, // using stored units as proxy for $ at risk
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return scored;
  })();

  const topGrowthOpps = (() => {
    const { journeyKey, multiplier } = currentOverviewConfig;

    const scored = products
      .map((p) => {
        const j = p.journey[journeyKey];
        if (!j) return null;

        // Growth opp: Surging demand + not overstocked
        if (p.demandStatus !== 'Surging') return null;
        if (!['Healthy', 'At Risk', 'Critical'].includes(p.inventoryStatus))
          return null;

        const used = j.used * multiplier;

        return {
          name: p.name,
          tag: 'High Demand',
          value: used, // using used units as proxy for growth potential
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return scored;
  })();

  // ====== Inventory list filters (independent of overview filter) ======

  const filteredInventory = products.filter((item) => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'critical')
      return item.inventoryStatus === 'Critical' || item.expiryRisk === 'High';
    if (selectedFilter === 'surging') return item.demandStatus === 'Surging';
    if (selectedFilter === 'expiry')
      return item.expiryRisk === 'High' || item.expiryRisk === 'Medium';
    return true;
  });

  const categories = [...new Set(products.map((p) => p.category))];

  const filteredProductsByCategory = journeySelectedCategory
    ? products.filter(
        (p) =>
          p.category === journeySelectedCategory &&
          (journeySearchText === '' ||
            p.name.toLowerCase().includes(journeySearchText.toLowerCase()))
      )
    : products.filter(
        (p) =>
          journeySearchText === '' ||
          p.name.toLowerCase().includes(journeySearchText.toLowerCase())
      );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Procurement Product Mapping System</h1>
              <p className="text-indigo-100 text-sm">RLHL Intelligence Platform</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-indigo-100">La Maison Restaurant</p>
                <p className="text-xs text-indigo-200">3 Locations</p>
              </div>
              <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex space-x-8">
            {['overview', 'inventory', 'heatmaps', 'journey', 'd3graph'].map((view) => (
              <button
                key={view}
                onClick={() => setSelectedView(view)}
                className={`py-4 px-2 border-b-2 font-medium text-sm capitalize transition-colors ${
                  selectedView === view
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                 {view === 'journey'
      ? 'Product Journey'
      : view === 'd3graph'
      ? 'D3 Graph'
      : view}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {selectedView === 'overview' && (
          <>
            {/* Overview header + time range filter */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Portfolio Risk & Growth Overview
                </h2>
                <p className="text-sm text-gray-600">
                  Aggregated from RLHL labels (demand, inventory, expiry) across all products.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Time range:</span>
                <select
                  value={overviewTimeRange}
                  onChange={(e) => setOverviewTimeRange(e.target.value)}
                  className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="7d">Last 7 days</option>
                  <option value="1m">Last 1 month</option>
                  <option value="3m">Last 3 months</option>
                  <option value="1y">Last 1 year</option>
                </select>
              </div>
            </div>

            {/* KPI Cards Section */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-8">
              {/* Revenue at Risk */}
              <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
                <div className="flex items-start justify-between mb-4">
                  <AlertCircle className="w-6 h-6 text-red-500" />
                  <TrendingDown className="w-5 h-5 text-red-400" />
                </div>
                <p className="text-red-600 text-sm font-semibold mb-1">Revenue at Risk</p>
                <p className="text-3xl font-bold text-gray-900 mb-2">
                  {formatCompactCurrency(overviewMetrics.revenueAtRiskUnits)}
                </p>
                <p className="text-xs text-gray-600">
                  Units at risk due to critical inventory / high expiry (
                  {currentOverviewConfig.label})
                </p>
              </div>

              {/* Overstock Capital */}
              <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
                <div className="flex items-start justify-between mb-4">
                  <Package className="w-6 h-6 text-yellow-500" />
                  <TrendingDown className="w-5 h-5 text-yellow-400" />
                </div>
                <p className="text-yellow-600 text-sm font-semibold mb-1">Overstock Capital</p>
                <p className="text-3xl font-bold text-gray-900 mb-2">
                  {formatCompactCurrency(overviewMetrics.overstockCapitalUnits)}
                </p>
                <p className="text-xs text-gray-600">
                  Inventory tied up in overstocked SKUs ({currentOverviewConfig.label})
                </p>
              </div>

              {/* Expiry Risk */}
              <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-orange-500">
                <div className="flex items-start justify-between mb-4">
                  <Clock className="w-6 h-6 text-orange-500" />
                  <TrendingUp className="w-5 h-5 text-orange-400" />
                </div>
                <p className="text-orange-600 text-sm font-semibold mb-1">Expiry Risk</p>
                <p className="text-3xl font-bold text-gray-900 mb-2">
                  {overviewMetrics.expiryRiskPercent.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-600">
                  Share of stored units with medium / high expiry risk (
                  {currentOverviewConfig.label})
                </p>
              </div>

              {/* RLHL Impact */}
              <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
                <div className="flex items-start justify-between mb-4">
                  <Zap className="w-6 h-6 text-green-500" />
                  <TrendingUp className="w-5 h-5 text-green-400" />
                </div>
                <p className="text-green-600 text-sm font-semibold mb-1">RLHL Impact</p>
                <p className="text-3xl font-bold text-gray-900 mb-2">
                  {overviewMetrics.rlhlImpact >= 0 ? '+' : ''}
                  {overviewMetrics.rlhlImpact.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-600">
                  Improvement over baseline 80% label confidence (current avg from AI labels)
                </p>
              </div>
            </div>

            {/* Product Health Heatmap Section (conceptual view, aligned with requirement doc) */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Product Health Snapshot</h2>
              <p className="text-sm text-gray-600 mb-6">
                Category-level view combining demand, inventory & expiry labels.
              </p>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                        Category
                      </th>
                      <th className="text-center py-3 px-3 text-sm font-semibold text-gray-700">
                        Demand
                      </th>
                      <th className="text-center py-3 px-3 text-sm font-semibold text-gray-700">
                        Inventory
                      </th>
                      <th className="text-center py-3 px-3 text-sm font-semibold text-gray-700">
                        Expiry
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => {
                      const catProducts = products.filter((p) => p.category === cat);
                      const total = catProducts.length || 1;

                      const surgingCount = catProducts.filter(
                        (p) => p.demandStatus === 'Surging'
                      ).length;
                      const criticalInvCount = catProducts.filter(
                        (p) => p.inventoryStatus === 'Critical' || p.inventoryStatus === 'At Risk'
                      ).length;
                      const expiryHighCount = catProducts.filter(
                        (p) => p.expiryRisk === 'High'
                      ).length;

                      const demandLabel =
                        surgingCount / total > 0.4
                          ? '↑ High Demand'
                          : surgingCount > 0
                          ? 'Watchlist'
                          : 'Stable';

                      const inventoryLabel =
                        criticalInvCount / total > 0.4
                          ? '$ Risk of Stock-outs'
                          : criticalInvCount > 0
                          ? 'Watchlist'
                          : '✓ Healthy';

                      const expiryLabel =
                        expiryHighCount / total > 0.4
                          ? '$ Expiry Risk'
                          : expiryHighCount > 0
                          ? 'Watchlist'
                          : '✓ Healthy';

                      const getCellClasses = (label) => {
                        if (label.startsWith('✓'))
                          return 'bg-green-100 text-green-700 border border-green-200';
                        if (label.includes('Risk'))
                          return 'bg-red-100 text-red-700 border border-red-200';
                        if (label === 'Watchlist')
                          return 'bg-orange-100 text-orange-700 border border-orange-200';
                        if (label.includes('High Demand'))
                          return 'bg-orange-100 text-orange-700 border border-orange-200';
                        return 'bg-gray-100 text-gray-700 border border-gray-200';
                      };

                      return (
                        <tr
                          key={cat}
                          className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                        >
                          <td className="py-3 px-4 text-sm font-semibold text-gray-900">
                            {cat}
                          </td>
                          <td
                            className={`text-center py-3 px-3 text-xs font-semibold rounded ${getCellClasses(
                              demandLabel
                            )}`}
                          >
                            {demandLabel}
                          </td>
                          <td
                            className={`text-center py-3 px-3 text-xs font-semibold rounded ${getCellClasses(
                              inventoryLabel
                            )}`}
                          >
                            {inventoryLabel}
                          </td>
                          <td
                            className={`text-center py-3 px-3 text-xs font-semibold rounded ${getCellClasses(
                              expiryLabel
                            )}`}
                          >
                            {expiryLabel}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center gap-4 mt-6 text-xs flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-500 rounded"></div>
                  <span className="text-gray-700">Healthy</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-orange-500 rounded"></div>
                  <span className="text-gray-700">Watchlist / High Demand</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-red-500 rounded"></div>
                  <span className="text-gray-700">High Risk (Stock-out / Expiry)</span>
                </div>
              </div>
            </div>

            {/* Bottom Section: Critical SKUs and Growth Opportunities */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Critical SKUs (dynamic, from products) */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-1">Top Critical SKUs</h3>
                <p className="text-xs text-gray-600 mb-4">
                  Immediate attention required (based on RLHL labels, {currentOverviewConfig.label})
                </p>
                <div className="space-y-3">
                  {topCriticalSkus.length === 0 && (
                    <p className="text-xs text-gray-500">
                      No SKUs currently flagged as critical for this time range.
                    </p>
                  )}
                  {topCriticalSkus.map((sku, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{sku.name}</p>
                        <span className="text-xs px-2 py-1 bg-red-200 text-red-700 rounded mt-1 inline-block">
                          {sku.tag}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-red-600">
                        {formatCompactCurrency(sku.value)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Growth Opportunities (dynamic, from products) */}
              <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-1">
                  Top Growth Opportunities
                </h3>
                <p className="text-xs text-gray-600 mb-4">
                  High demand momentum with capacity to grow (
                  {currentOverviewConfig.label})
                </p>
                <div className="space-y-3">
                  {topGrowthOpps.length === 0 && (
                    <p className="text-xs text-gray-500">
                      No strong growth opportunities detected for this time range.
                    </p>
                  )}
                  {topGrowthOpps.map((opp, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{opp.name}</p>
                        <span className="text-xs px-2 py-1 bg-green-200 text-green-700 rounded mt-1 inline-block">
                          {opp.tag}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-green-600">
                        {formatCompactCurrency(opp.value)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {selectedView === 'inventory' && (
          <>
            <div className="flex space-x-3 mb-6">
              {['all', 'critical', 'surging', 'expiry'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setSelectedFilter(filter)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    selectedFilter === filter
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-200'
                  }`}
                >
                  {filter === 'all'
                    ? 'All Items'
                    : filter === 'expiry'
                    ? 'Expiry Risk'
                    : filter}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Demand
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Inventory
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Stock
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Expiry Risk
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Supplier
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      AI Confidence
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredInventory.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{item.name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500">{item.category}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {editingCell?.productId === item.id &&
                        editingCell?.field === 'demandStatus' ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="px-2 py-1 border border-gray-300 rounded text-xs"
                              placeholder="Surging, Stable, Declining"
                            />
                            <button
                              onClick={() => saveEdit(item.id, 'demandStatus')}
                              className="text-green-600 hover:text-green-800"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="text-red-600 hover:text-red-800"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                                item.demandStatus
                              )}`}
                            >
                              {item.demandStatus}
                            </span>
                            <button
                              onClick={() =>
                                startEditing(
                                  item.id,
                                  'demandStatus',
                                  item.demandStatus
                                )
                              }
                              className="text-gray-400 hover:text-gray-600"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {editingCell?.productId === item.id &&
                        editingCell?.field === 'inventoryStatus' ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="px-2 py-1 border border-gray-300 rounded text-xs"
                              placeholder="Healthy, Critical, At Risk, Overstocked"
                            />
                            <button
                              onClick={() => saveEdit(item.id, 'inventoryStatus')}
                              className="text-green-600 hover:text-green-800"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="text-red-600 hover:text-red-800"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                                item.inventoryStatus
                              )}`}
                            >
                              {item.inventoryStatus}
                            </span>
                            <button
                              onClick={() =>
                                startEditing(
                                  item.id,
                                  'inventoryStatus',
                                  item.inventoryStatus
                                )
                              }
                              className="text-gray-400 hover:text-gray-600"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {item.currentStock} / {item.reorderPoint}
                        </div>
                        <div className="text-xs text-gray-500">
                          {item.daysToExpiry}d to expiry
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {editingCell?.productId === item.id &&
                        editingCell?.field === 'expiryRisk' ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="px-2 py-1 border border-gray-300 rounded text-xs"
                              placeholder="High, Medium, Low"
                            />
                            <button
                              onClick={() => saveEdit(item.id, 'expiryRisk')}
                              className="text-green-600 hover:text-green-800"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="text-red-600 hover:text-red-800"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                                item.expiryRisk
                              )}`}
                            >
                              {item.expiryRisk}
                            </span>
                            <button
                              onClick={() =>
                                startEditing(item.id, 'expiryRisk', item.expiryRisk)
                              }
                              className="text-gray-400 hover:text-gray-600"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{item.supplier}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                            <div
                              className="bg-indigo-600 h-2 rounded-full"
                              style={{ width: `${item.confidence}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-600">
                            {item.confidence}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-500 mt-4">
              💡 Click the edit icon to update AI-generated labels. Your feedback feeds the
              RLHL loop and improves accuracy over time.
            </p>
          </>
        )}

        {selectedView === 'heatmaps' && (
          <>
            <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 mb-6">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Heatmaps Over Time
                </h2>
                <p className="text-sm text-gray-600">
                  Analyze product demand and inventory trends across different time periods
                </p>
              </div>

              <div className="flex flex-col lg:flex-row gap-6 mb-8">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    View Type
                  </label>
                  <div className="flex gap-2">
                    {['demand', 'inventory'].map((view) => (
                      <button
                        key={view}
                        onClick={() => setHeatmapView(view)}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                          heatmapView === view
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {view === 'demand' ? 'Demand Trends' : 'Inventory Trends'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Time Period
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {['hourly', 'daily', 'weekly', 'monthly'].map((range) => (
                      <button
                        key={range}
                        onClick={() => setHeatmapTimeRange(range)}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                          heatmapTimeRange === range
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {range.charAt(0).toUpperCase() + range.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {heatmapView === 'demand' && (
                <div>
                  <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div>
                       <p className="text-sm font-semibold text-blue-900 mb-1">
  How Demand Trends Are Calculated
</p>

<p className="text-xs text-blue-800">
  Demand trends are represented using demand intensity scores ranging from 0–100.
  These values reflect relative demand strength across different time periods 
  (hourly, daily, weekly, monthly). The intensity is derived from observed patterns 
  such as peak serving hours, weekend demand, and category behavior. These scores 
  help visualize demand momentum rather than exact sales quantities.
</p>

                      </div>
                    </div>
                  </div>
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Demand Intensity Heatmap -{' '}
                      {heatmapTimeRange.charAt(0).toUpperCase() +
                        heatmapTimeRange.slice(1)}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {heatmapTimeRange === 'hourly' &&
                        'Shows demand intensity (0-100) for each product across 24 hours'}
                      {heatmapTimeRange === 'daily' &&
                        'Shows demand intensity (0-100) for each product across 7 days of the week'}
                      {heatmapTimeRange === 'weekly' &&
                        'Shows demand intensity (0-100) for each product across 7 weeks'}
                      {heatmapTimeRange === 'monthly' &&
                        'Shows demand intensity (0-100) for each product across 12 months'}
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50">
                            Product
                          </th>
                          {heatmapTimeRange === 'hourly' &&
                            Array.from({ length: 24 }, (_, i) => (
                              <th
                                key={i}
                                className="text-center py-3 px-2 text-xs font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50"
                              >
                                {i}h
                              </th>
                            ))}
                          {heatmapTimeRange === 'daily' &&
                            ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                              <th
                                key={day}
                                className="text-center py-3 px-2 text-sm font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50"
                              >
                                {day}
                              </th>
                            ))}
                          {heatmapTimeRange === 'weekly' &&
                            Array.from({ length: 7 }, (_, i) => (
                              <th
                                key={i}
                                className="text-center py-3 px-2 text-xs font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50"
                              >
                                W{i + 1}
                              </th>
                            ))}
                          {heatmapTimeRange === 'monthly' &&
                            [
                              'Jan',
                              'Feb',
                              'Mar',
                              'Apr',
                              'May',
                              'Jun',
                              'Jul',
                              'Aug',
                              'Sep',
                              'Oct',
                              'Nov',
                              'Dec',
                            ].map((month) => (
                              <th
                                key={month}
                                className="text-center py-3 px-2 text-xs font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50"
                              >
                                {month}
                              </th>
                            ))}
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((product) => (
                          <tr
                            key={product.name}
                            className="hover:bg-indigo-50 transition-colors"
                          >
                            <td className="py-4 px-4 text-sm font-medium text-gray-900 bg-white">
                              {product.name}
                            </td>
                            {product.demandTrend[heatmapTimeRange].map((value, idx) => (
                              <td key={idx} className="py-4 px-2">
                                <HeatmapCell value={value} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-6 text-xs text-gray-600 flex flex-wrap gap-4">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: '#22c55e' }}
                      ></div>
                      <span>Low (&lt;40)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: '#84cc16' }}
                      ></div>
                      <span>Moderate (40-60)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: '#f59e0b' }}
                      ></div>
                      <span>Medium (60-75)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: '#ea580c' }}
                      ></div>
                      <span>High (75-90)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: '#dc2626' }}
                      ></div>
                      <span>Peak (90+)</span>
                    </div>
                  </div>
                </div>
              )}

              {heatmapView === 'inventory' && (
                <div>
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Inventory Level Heatmap -{' '}
                      {heatmapTimeRange.charAt(0).toUpperCase() +
                        heatmapTimeRange.slice(1)}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {heatmapTimeRange === 'hourly' &&
                        'Shows inventory levels for each product across 24 hours'}
                      {heatmapTimeRange === 'daily' &&
                        'Shows inventory levels for each product across 7 days of the week'}
                      {heatmapTimeRange === 'weekly' &&
                        'Shows inventory levels for each product across 7 weeks'}
                      {heatmapTimeRange === 'monthly' &&
                        'Shows inventory levels for each product across 12 months'}
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr>
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50">
                            Product
                          </th>
                          {heatmapTimeRange === 'hourly' &&
                            Array.from({ length: 24 }, (_, i) => (
                              <th
                                key={i}
                                className="text-center py-3 px-2 text-xs font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50"
                              >
                                {i}h
                              </th>
                            ))}
                          {heatmapTimeRange === 'daily' &&
                            ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                              <th
                                key={day}
                                className="text-center py-3 px-2 text-sm font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50"
                              >
                                {day}
                              </th>
                            ))}
                          {heatmapTimeRange === 'weekly' &&
                            Array.from({ length: 7 }, (_, i) => (
                              <th
                                key={i}
                                className="text-center py-3 px-2 text-xs font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50"
                              >
                                W{i + 1}
                              </th>
                            ))}
                          {heatmapTimeRange === 'monthly' &&
                            [
                              'Jan',
                              'Feb',
                              'Mar',
                              'Apr',
                              'May',
                              'Jun',
                              'Jul',
                              'Aug',
                              'Sep',
                              'Oct',
                              'Nov',
                              'Dec',
                            ].map((month) => (
                              <th
                                key={month}
                                className="text-center py-3 px-2 text-xs font-semibold text-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50"
                              >
                                {month}
                              </th>
                            ))}
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((product) => (
                          <tr
                            key={product.name}
                            className="hover:bg-indigo-50 transition-colors"
                          >
                            <td className="py-4 px-4 text-sm font-medium text-gray-900 bg-white">
                              {product.name}
                            </td>
                            {product.inventoryTrend[heatmapTimeRange].map((value, idx) => (
                              <td key={idx} className="py-4 px-2">
                                <HeatmapCell value={value} isInventory={true} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {selectedView === 'journey' && (
  <>
    <div className="bg-white rounded-lg shadow-sm p-5 border border-gray-100 mb-5">
      <div className="flex flex-col gap-4">

        {/* Category Filter */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Category</label>
          <div className="flex gap-2 flex-wrap">
            {categories.map(category => (
              <button
                key={category}
                onClick={() => setJourneySelectedCategory(category)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  journeySelectedCategory === category
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Search + Time Filter */}
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">

          {/* Search */}
          <div className="flex-1 w-full">
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Search Products</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={journeySearchText}
                onChange={(e) => setJourneySearchText(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-50 text-gray-900 placeholder-gray-500 border border-gray-200 focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Time Filter */}
          <div className="w-full lg:w-auto">
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Time Period</label>
            <div className="flex gap-2">
              {["daily", "weekly", "monthly", "yearly"].map(range => (
                <button
                  key={range}
                  onClick={() => setJourneyTimeRange(range)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                    journeyTimeRange === range
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {range.charAt(0).toUpperCase() + range.slice(1)}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>

    {/* Product List */}
    <div className="bg-white rounded-lg shadow-md p-6 border border-gray-100 space-y-10">

      {filteredProductsByCategory.length > 0 ? (
        filteredProductsByCategory.map(product => {
          const journeyData = product.journey[journeyTimeRange];
          const fulfillmentRate = Math.round((journeyData.used / journeyData.order) * 100);

          const stages = [
            { label: "Order", value: journeyData.order, bgColor: "from-blue-400 to-blue-600" },
            { label: "Delivered", value: journeyData.delivered, bgColor: "from-cyan-400 to-cyan-600" },
            { label: "Received", value: journeyData.received, bgColor: "from-green-400 to-green-600" },
            { label: "Stored", value: journeyData.stored, bgColor: "from-amber-400 to-amber-600" },
            { label: "Used", value: journeyData.used, bgColor: "from-red-400 to-red-600" }
          ];

          return (
            <div
              key={product.id}
              className="pt-4 pb-6 border-b border-gray-200 cursor-pointer hover:bg-gray-50 rounded-lg transition"
              onClick={() => openJourneyDrawer(product)}
            >
              
              {/* Header */}
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{product.name}</h3>
                  <p className="text-xs text-gray-600 mt-0.5">{product.category} • {product.supplier}</p>
                </div>
                <span className="px-3 py-1.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-bold rounded-full shadow">
                  {fulfillmentRate}% Fulfillment
                </span>
              </div>

              {/* Circular Stage Indicators */}
              <div className="flex items-center justify-between gap-3 mb-6 flex-wrap lg:flex-nowrap">
                {stages.map((stage, idx) => (
                  <div key={idx} className="flex flex-col items-center flex-1 min-w-fit">
                    <div
                      className={`bg-gradient-to-br ${stage.bgColor} rounded-full w-20 h-20 flex flex-col items-center justify-center shadow-md`}
                    >
                      <span className="text-xl font-bold text-white">{stage.value}</span>
                      <span className="text-[10px] text-white opacity-90 mt-0.5">{stage.label}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Insights */}
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-3 rounded-lg border-l-4 border-indigo-500">
                <p className="text-sm text-indigo-900 font-medium">{product.insights}</p>
              </div>

            </div>
          );
        })
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500 text-lg">No products found matching your filters.</p>
        </div>
      )}

    </div>
  </>
)}

{selectedView === "d3graph" && (
  <div className="bg-white rounded-lg shadow-lg p-6 min-h-[650px]">
    <ChordDiagram />
  </div>
)}

      </div>

{drawerProduct && (
  <div className="fixed inset-0 bg-black/40 z-50 flex justify-end">
    <div className="w-full max-w-xl bg-white h-full p-6 overflow-y-auto shadow-2xl animate-slideLeft">

      {/* Header */}
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            {drawerProduct.name} – Journey Insights
          </h2>
          <p className="text-sm text-gray-500">{drawerProduct.category} • {drawerProduct.supplier}</p>
        </div>
        <button 
          onClick={() => setDrawerProduct(null)} 
          className="text-gray-500 hover:text-gray-700 text-2xl"
        >
          ×
        </button>
      </div>

      {(() => {
        const jd = drawerProduct.journey[journeyTimeRange];

        const fulfillment = Math.round((jd.used / jd.order) * 100);
        const wastage = Math.max(jd.received - jd.used, 0);
        const wastageRate = Math.round((wastage / jd.received) * 100);

        const funnelData = [
          { stage: "Order", value: jd.order },
          { stage: "Delivered", value: jd.delivered },
          { stage: "Received", value: jd.received },
          { stage: "Stored", value: jd.stored },
          { stage: "Used", value: jd.used },
        ];

        const storageTrend = [
          { label: "Received", stored: jd.received, used: jd.used },
          { label: "Stored", stored: jd.stored, used: jd.used },
        ];

        return (
          <>

            {/* Key Stats Section */}
            <div className="grid grid-cols-2 gap-4 mb-8">

              <div className="p-4 rounded-lg border bg-indigo-50 border-indigo-200">
                <p className="text-xs text-indigo-700 font-semibold">Fulfillment Rate</p>
                <p className="text-2xl font-bold text-indigo-900 mt-1">{fulfillment}%</p>
              </div>

              <div className="p-4 rounded-lg border bg-red-50 border-red-200">
                <p className="text-xs text-red-700 font-semibold">Wastage</p>
                <p className="text-2xl font-bold text-red-900 mt-1">{wastage}</p>
                <p className="text-xs text-red-600">{wastageRate}% of received</p>
              </div>

              <div className="p-4 rounded-lg border bg-amber-50 border-amber-200">
                <p className="text-xs text-amber-700 font-semibold">Stock Efficiency</p>
                <p className="text-xl font-bold text-amber-900 mt-1">
                  {(jd.used / jd.stored * 100).toFixed(1)}%
                </p>
              </div>

              <div className="p-4 rounded-lg border bg-green-50 border-green-200">
                <p className="text-xs text-green-700 font-semibold">Delivered Accuracy</p>
                <p className="text-xl font-bold text-green-900 mt-1">
                  {(jd.delivered / jd.order * 100).toFixed(1)}%
                </p>
              </div>

            </div>


            {/* Funnel Chart */}
            <h3 className="text-sm font-semibold text-gray-800 mb-2">Order → Usage Process</h3>
            <p className="text-xs text-gray-500 mb-3">
              This funnel shows how units move through each operational stage.
            </p>

            <div className="h-56 mb-10 bg-gray-50 rounded-lg p-2 shadow-sm">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="stage" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value">
                    {funnelData.map((_, i) => (
                      <Cell
                        key={i}
                        fill={
                          i === 0 ? "#4f46e5" : 
                          i === funnelData.length - 1 ? "#dc2626" : "#6366f1"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>


         {/* Consumption Trend Chart */}
<h3 className="text-sm font-semibold text-gray-800 mb-2">
  Consumption Trend ({journeyTimeRange.charAt(0).toUpperCase() + journeyTimeRange.slice(1)})
</h3>
<p className="text-xs text-gray-500 mb-3">
  Shows how the product is consumed over the selected time period.
</p>

<div className="h-60 bg-gray-50 rounded-lg p-2 shadow-sm">
  <ResponsiveContainer width="100%" height="100%">
    <LineChart data={generateConsumptionTrend(jd.used, journeyTimeRange)}>
      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
      <XAxis dataKey="label" />
      <YAxis />
      <Tooltip />
      <Line
        type="monotone"
        dataKey="value"
        stroke="#dc2626"
        strokeWidth={2}
        dot={{ r: 3 }}
      />
    </LineChart>
  </ResponsiveContainer>
</div>


            {/* Product Insight Box */}
            <div className="mt-8 bg-gradient-to-r from-indigo-50 to-purple-50 p-4 rounded-lg border-l-4 border-indigo-500 shadow-sm">
              <p className="text-sm text-indigo-900 font-medium leading-relaxed">
                {drawerProduct.insights}
              </p>
            </div>
          </>
        );
      })()}
    </div>
  </div>
)}

    </div>
  );
};

export default App;
