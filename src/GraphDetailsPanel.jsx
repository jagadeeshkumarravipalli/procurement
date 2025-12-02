// src/GraphDetailsPanel.jsx
import React from "react";
import { Package, TrendingUp, AlertCircle, Layers, Factory, Info } from "lucide-react";

export default function GraphDetailsPanel({ step, path, selectedProducts, rangeLabel }) {
  if (!selectedProducts || selectedProducts.length === 0)
    return (
      <div className="p-6 text-center text-slate-500 text-sm">
        Select a node on the right side of the Sankey graph.
      </div>
    );

  const p = selectedProducts[0]; // when filtering, typically one product is selected

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5 bg-white border-l border-slate-200">

      <div>
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <Layers className="text-indigo-600" />  
          Flow Details
        </h2>
        <p className="text-xs text-slate-500">
          Level {step + 1} of 5 · {rangeLabel}
        </p>
      </div>

      {/* Active Path */}
      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
        <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
          <Info size={14} />
          Selection Path
        </h3>

        <div className="text-xs space-y-1">
          <p>Subcategory: <span className="font-semibold">{path.subcategory || "All"}</span></p>
          <p>Type: <span className="font-semibold">{path.type || "All"}</span></p>
          <p>Brand: <span className="font-semibold">{path.brand || "All"}</span></p>
          <p>Product: <span className="font-semibold">{path.product || "All"}</span></p>
        </div>
      </div>

      {/* Product Card */}
      {step >= 3 && (
        <div className="p-4 rounded-xl bg-white border border-blue-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase">
            Product
          </p>
          <p className="text-lg font-bold text-slate-900">{p.name}</p>

          <div className="flex justify-between mt-2 text-xs">
            <span className="text-slate-600">{p.brand}</span>
            <span className="text-blue-700 font-medium">{p.category}</span>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            <StatusBadge label="Demand" value={p.demandStatus} />
            <StatusBadge label="Inventory" value={p.inventoryStatus} />
            <StatusBadge label="Expiry Risk" value={p.expiryRisk} />
            <StatusBadge label="Confidence" value={p.confidence + "%"} />
          </div>
        </div>
      )}

      {/* Journey */}
      {step >= 3 && (
        <div className="p-4 bg-white rounded-xl border border-slate-200">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">
            Product Journey
          </h3>

          <JourneyRow label="Order" value={p.journey.daily.order} />
          <JourneyRow label="Delivered" value={p.journey.daily.delivered} />
          <JourneyRow label="Received" value={p.journey.daily.received} />
          <JourneyRow label="Stored" value={p.journey.daily.stored} />
          <JourneyRow label="Used" value={p.journey.daily.used} />
        </div>
      )}

      {/* Store Distribution (step = 4) */}
      {step === 4 && (
        <StoreDistributionCard products={selectedProducts} />
      )}
    </div>
  );
}

const StatusBadge = ({ label, value }) => (
  <div className="p-2 text-xs rounded-lg bg-slate-50 border border-slate-300">
    <p className="text-slate-500">{label}</p>
    <p className="text-slate-700 font-bold">{value}</p>
  </div>
);

const JourneyRow = ({ label, value }) => (
  <div className="flex justify-between text-sm py-1">
    <span className="text-slate-600">{label}</span>
    <span className="font-semibold text-slate-800">{value}</span>
  </div>
);

const StoreDistributionCard = ({ products }) => {
  const p = products[0];

  // Example weights from your final step
  const weights = [0.25, 0.2, 0.2, 0.15, 0.1, 0.1];
  const total = p.journey.daily.used;

  return (
    <div className="p-4 rounded-xl bg-white border border-slate-200">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">
        Store Distribution
      </h3>

      {weights.map((w, i) => (
        <div key={i} className="flex justify-between py-1 text-sm">
          <span className="text-slate-600">Store {i + 1}</span>
          <span className="font-semibold text-slate-800">
            {Math.round(total * w)} units
          </span>
        </div>
      ))}
    </div>
  );
};
