// src/ChordGraph.js
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import { sankey as d3Sankey, sankeyLinkHorizontal } from "d3-sankey";
import { FilterX, Zap } from "lucide-react";

import { pharmacyData } from "./pharmacyData";
import GraphDetailsPanel from "./GraphDetailsPanel";


// Two-column drill-down Sankey for Pharmacy Hub → Stores.
// Levels:
//
// 0: Categories     → Subcategories
// 1: Subcategories  → Types
// 2: Types          → Brands
// 3: Brands         → Products
// 4: Products       → Stores
//
// Right-side click drills down to next level.
// Time range affects volume: 7d / 1m / 3m / 1y.

const STORE_NAMES = [
  "Branch - Downtown",
  "Branch - City Center",
  "Branch - North Clinic",
  "Branch - South Clinic",
  "Warehouse - East",
  "Warehouse - West",
];

const timeRanges = [
  { id: "7d", label: "Last 7 days" },
  { id: "1m", label: "Last 1 month" },
  { id: "3m", label: "Last 3 months" },
  { id: "1y", label: "Last 1 year" },
];

// map range → journey key & multiplier
const getUsedForRange = (p, range) => {
  const j = p.journey;
  if (!j) return 10;
  switch (range) {
    case "7d":
      return j.weekly?.used ?? j.daily?.used * 7 ?? 10;
    case "1m":
      return j.monthly?.used ?? j.weekly?.used * 4 ?? 20;
    case "3m":
      return (j.monthly?.used ?? j.weekly?.used * 4 ?? 20) * 3;
    case "1y":
      return j.yearly?.used ?? j.monthly?.used * 12 ?? 50;
    default:
      return j.monthly?.used ?? 20;
  }
};

const ChordDiagram = () => {
  const svgRef = useRef(null);

  const products = pharmacyData.products || [];

  const [step, setStep] = useState(0); // 0..4
  const [path, setPath] = useState({
    subcategory: null,
    type: null,
    brand: null,
    product: null,
  });
  const [activeLabel, setActiveLabel] = useState(null);
  const [range, setRange] = useState("1m"); // default 1 month

  const stepConfigs = [
    {
      leftDim: "category",
      rightDim: "subcategory",
      selectDim: "subcategory",
      title: "Categories → Subcategories",
      description: "Pharmacy categories at the hub flowing into subcategories.",
    },
    {
      leftDim: "subcategory",
      rightDim: "type",
      selectDim: "type",
      title: "Subcategories → Types",
      description: "Subcategories breaking down into therapeutic types.",
    },
    {
      leftDim: "type",
      rightDim: "brand",
      selectDim: "brand",
      title: "Types → Brands",
      description: "Types flowing into brands dispensed from the hub.",
    },
    {
      leftDim: "brand",
      rightDim: "product",
      selectDim: "product",
      title: "Brands → Products",
      description: "Brands broken into individual SKUs.",
    },
    {
      leftDim: "product",
      rightDim: "store",
      selectDim: null,
      title: "Products → Branches / Stores",
      description:
        "Final distribution of a product across pharmacy branches and warehouses.",
    },
  ];

  const currentConfig = stepConfigs[step];

  // Slight enrichment (just to ensure all fields present)
  const enrichedProducts = useMemo(
    () =>
      products.map((p) => ({
        ...p,
        subcategory: p.subcategory || p.category || "General",
        type: p.type || p.subcategory || p.category || "Type",
        brand: p.brand || p.supplier || "Generic Brand",
      })),
    [products]
  );

  // Compute active products used both in the graph AND the details panel
const activeProducts = useMemo(() => {
  let list = enrichedProducts;

  if (path.subcategory) {
    list = list.filter((p) => p.subcategory === path.subcategory);
  }
  if (path.type) {
    list = list.filter((p) => p.type === path.type);
  }
  if (path.brand) {
    list = list.filter((p) => p.brand === path.brand);
  }
  if (path.product) {
    list = list.filter((p) => p.name === path.product);
  }

  return list.length ? list : enrichedProducts;
}, [enrichedProducts, path]);

  const resetAll = () => {
    setStep(0);
    setPath({ subcategory: null, type: null, brand: null, product: null });
    setActiveLabel(null);
  };

  const handleNodeClick = (node) => {
    const { selectDim } = currentConfig;
    if (!selectDim || node.dimension !== selectDim) return;

    const value = node.name;
    setActiveLabel(value);

    setPath((prev) => {
      const updated = { ...prev };

      if (selectDim === "subcategory") {
        updated.subcategory = value;
        updated.type = null;
        updated.brand = null;
        updated.product = null;
      } else if (selectDim === "type") {
        updated.type = value;
        updated.brand = null;
        updated.product = null;
      } else if (selectDim === "brand") {
        updated.brand = value;
        updated.product = null;
      } else if (selectDim === "product") {
        updated.product = value;
      }

      return updated;
    });

    setStep((prev) => Math.min(prev + 1, stepConfigs.length - 1));
  };

  useEffect(() => {
    if (!svgRef.current || enrichedProducts.length === 0) return;

    const width = 800;
    const height = 500;
    const margin = { top: 40, right: 120, bottom: 40, left: 120 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const rootG = svg
      .attr("width", width)
      .attr("height", height)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const getDim = (p, dim) => {
      if (dim === "category") return p.category;
      if (dim === "subcategory") return p.subcategory;
      if (dim === "type") return p.type;
      if (dim === "brand") return p.brand;
      if (dim === "product") return p.name;
      return null;
    };

    const { leftDim, rightDim } = currentConfig;

    const nodeMap = new Map();
    const linkMap = new Map();

    const ensureNode = (side, label, dimension) => {
      const id = `${side}:${dimension}:${label}`;
      if (!nodeMap.has(id)) {
        nodeMap.set(id, { id, name: label, side, dimension });
      }
      return nodeMap.get(id);
    };

    const addLink = (leftLabel, rightLabel, value) => {
      const leftId = `left:${leftDim}:${leftLabel}`;
      const rightId = `right:${rightDim}:${rightLabel}`;
      const key = `${leftId}|${rightId}`;

      if (!linkMap.has(key)) {
        linkMap.set(key, {
          source: leftId,
          target: rightId,
          value: 0,
        });
      }
      linkMap.get(key).value += value;
    };

    if (rightDim !== "store") {
      // Normal levels (not store)
      activeProducts.forEach((p) => {
        const leftVal = getDim(p, leftDim);
        const rightVal = getDim(p, rightDim);
        if (!leftVal || !rightVal) return;

        const used = getUsedForRange(p, range) || 10;

        ensureNode("left", leftVal, leftDim);
        ensureNode("right", rightVal, rightDim);
        addLink(leftVal, rightVal, used);
      });
    } else {
      // Final level: product → store (split based on simple weights)
      activeProducts.forEach((p) => {
        const productLabel = getDim(p, leftDim);
        if (!productLabel) return;

        const used = getUsedForRange(p, range) || 10;
        const weights = [0.25, 0.2, 0.2, 0.15, 0.1, 0.1];

        ensureNode("left", productLabel, leftDim);

        STORE_NAMES.forEach((storeName, i) => {
          const units = Math.max(1, Math.round(used * weights[i]));
          ensureNode("right", storeName, rightDim);
          addLink(productLabel, storeName, units);
        });
      });
    }

    const nodes = Array.from(nodeMap.values());
    const links = Array.from(linkMap.values());
    if (!nodes.length || !links.length) return;

    const sankeyGen = d3Sankey()
      .nodeId((d) => d.id)
      .nodeWidth(12)
      .nodePadding(50)
      .extent([
        [0, 0],
        [innerWidth, innerHeight],
      ]);

    const graph = sankeyGen({
      nodes: nodes.map((d) => ({ ...d })),
      links: links.map((d) => ({ ...d })),
    });

    const leftNames = graph.nodes
      .filter((n) => n.side === "left")
      .map((n) => n.name);
    const colorLeft = d3
      .scaleOrdinal()
      .domain(leftNames)
      .range([
        "#2563eb",
        "#16a34a",
        "#f97316",
        "#6366f1",
        "#ec4899",
        "#22c55e",
        "#0ea5e9",
        "#f59e0b",
        "#a855f7",
        "#ef4444",
      ]);

    // LINKS
    const linkG = rootG.append("g").attr("fill", "none");

    linkG
      .selectAll("path")
      .data(graph.links)
      .enter()
      .append("path")
      .attr("d", sankeyLinkHorizontal())
      .attr("stroke", (d) => colorLeft(d.source.name))
      .attr("stroke-width", (d) => Math.max(1, d.width * 0.15))
      .attr("stroke-opacity", 0.7)
      .on("mouseover", function () {
        d3.select(this).attr("stroke-opacity", 0.9);
      })
      .on("mouseout", function () {
        d3.select(this).attr("stroke-opacity", 0.45);
      })
      .append("title")
      .text((d) => `${d.source.name} → ${d.target.name}\n${d.value} units`);

    // NODES
    const nodeG = rootG
      .append("g")
      .selectAll("g")
      .data(graph.nodes)
      .enter()
      .append("g")
      .attr("transform", (d) => `translate(${d.x0},${d.y0})`)
      .style("cursor", (d) =>
        d.dimension === currentConfig.selectDim && currentConfig.selectDim
          ? "pointer"
          : "default"
      )
      .on("click", (_, d) => handleNodeClick(d));

    nodeG
      .append("rect")
      .attr("height", (d) => Math.max(4, (d.y1 - d.y0) * 0.65))
      .attr("width", (d) => d.x1 - d.x0)
      .attr("rx", 3)
      .attr("ry", 3)
      .attr("fill", (d) =>
        d.side === "left" ? colorLeft(d.name) : "#e5e7eb"
      )
      .attr("stroke", "#ffffff")
      .attr("stroke-width", 1.5)
      .append("title")
      .text((d) =>
        d.value ? `${d.name}\n${d.value} units` : d.name
      );

    nodeG
      .append("text")
      .attr("x", (d) => (d.side === "left" ? -15 : d.x1 - d.x0 + 15))
      .attr("y", (d) => (d.y1 - d.y0) / 2)
      .attr("dy", "0.35em")
      .attr("text-anchor", (d) => (d.side === "left" ? "end" : "start"))
      .style("font-size", "13px")
.style("font-weight", "600")
.style("pointer-events", "none")
      .style("fill", "#111827")
      .text((d) => d.name);
  }, [enrichedProducts, step, path, currentConfig, range]);

  const FilterChip = ({ label, value }) => (
    <span
      className={`inline-flex items-center px-2 py-1 rounded-full border text-[11px] ${
        value
          ? "border-indigo-200 bg-indigo-50 text-indigo-800"
          : "border-slate-200 bg-white text-slate-500"
      }`}
    >
      <span className="font-semibold mr-1">{label}:</span>
      <span>{value || "All"}</span>
    </span>
  );

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header + time range filter */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-indigo-500" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pharmacy Hub → Branch Flow
            </h2>
            <p className="text-xs text-slate-500">
              {currentConfig.title} &middot; {currentConfig.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
            {timeRanges.map((r) => (
              <button
                key={r.id}
                onClick={() => setRange(r.id)}
                className={`px-3 py-1.5 ${
                  range === r.id
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {r.id === "7d"
                  ? "7d"
                  : r.id === "1m"
                  ? "1m"
                  : r.id === "3m"
                  ? "3m"
                  : "1y"}
              </button>
            ))}
          </div>

          <button
            onClick={resetAll}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FilterX className="w-3 h-3" />
            Reset to Categories
          </button>
        </div>
      </div>

      <div className="flex bg-slate-50 rounded-xl border border-slate-200 shadow-inner mb-4">
  
  {/* Left: Sankey Graph */}
  <div className="flex-1">
    <svg ref={svgRef} />
  </div>

  {/* Right: Details Panel */}
  <div className="w-[350px] border-l border-slate-200 bg-white">
    <GraphDetailsPanel
      step={step}
      path={path}
      selectedProducts={activeProducts}
      rangeLabel={timeRanges.find((r) => r.id === range)?.label}
    />
  </div>

</div>

      {/* Status / Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div>
          <p className="font-semibold text-slate-700 mb-1">Active Node</p>
          <p className="text-slate-600">
            {activeLabel
              ? activeLabel
              : "Click a node on the right side to drill into the next level of the flow."}
          </p>
        </div>

        <div>
          <p className="font-semibold text-slate-700 mb-1">Current Path</p>
          <div className="flex flex-wrap gap-1">
            <FilterChip label="Subcategory" value={path.subcategory} />
            <FilterChip label="Type" value={path.type} />
            <FilterChip label="Brand" value={path.brand} />
            <FilterChip label="Product" value={path.product} />
          </div>
        </div>

        <div>
          <p className="font-semibold text-slate-700 mb-1">Time Range</p>
          <p className="text-slate-500">
            {timeRanges.find((r) => r.id === range)?.label} &middot; Level{" "}
            {step + 1} of 5
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChordDiagram;
