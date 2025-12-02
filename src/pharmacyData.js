// src/pharmacyData.js

// Central hub & branches
export const HUB_NAME = "Central Pharmacy Hub";

export const STORE_NAMES = [
  "Branch - Downtown",
  "Branch - City Center",
  "Branch - North Clinic",
  "Branch - South Clinic",
  "Warehouse - East",
  "Warehouse - West",
];

// Small helper to generate trend arrays
const makeSeries = (len, base) =>
  Array.from({ length: len }, (_, i) =>
    Math.max(
      5,
      Math.round(
        base *
          (0.75 +
            0.35 *
              Math.sin((i / Math.max(1, len - 1)) * Math.PI * 1.2))
      )
    )
  );

// Generate demand / inventory trends
const makeTrends = (base) => ({
  demandTrend: {
    hourly: makeSeries(24, base * 0.8),
    daily: makeSeries(7, base),
    weekly: makeSeries(7, base * 1.1),
    monthly: makeSeries(12, base * 1.2),
  },
  inventoryTrend: {
    hourly: makeSeries(24, base * 1.4),
    daily: makeSeries(7, base * 1.3),
    weekly: makeSeries(7, base * 1.2),
    monthly: makeSeries(12, base * 1.1),
  },
});

// Journey generator (order → delivered → received → stored → used)
const makeJourney = (baseUsed) => {
  const usedD = baseUsed;
  const storedD = Math.round(usedD * 1.35);
  const receivedD = Math.round(storedD * 1.05);
  const deliveredD = Math.round(receivedD * 1.03);
  const orderD = Math.round(deliveredD * 1.05);

  const mult = (n) => ({
    order: orderD * n,
    delivered: deliveredD * n,
    received: receivedD * n,
    stored: storedD * n,
    used: usedD * n,
  });

  return {
    daily: mult(1),
    weekly: mult(7),
    monthly: mult(30),
    yearly: mult(365),
  };
};

// Pharmacy hierarchy templates
const templates = [
  // MEDICINES – Antibiotics
  {
    category: "Medicines",
    subcategory: "Antibiotics",
    type: "Penicillins",
    brand: "Cipla",
    baseName: "Amoxicillin",
    variants: ["250mg Tablet", "500mg Tablet"],
    demandStatus: "Surging",
    inventoryStatus: "Critical",
    expiryRisk: "High",
    baseUsed: 45,
  },
  {
    category: "Medicines",
    subcategory: "Antibiotics",
    type: "Macrolides",
    brand: "Sun Pharma",
    baseName: "Azithromycin",
    variants: ["250mg Tablet", "500mg Tablet"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Medium",
    baseUsed: 35,
  },

  // MEDICINES – Analgesics & Antipyretics
  {
    category: "Medicines",
    subcategory: "Analgesics",
    type: "NSAIDs",
    brand: "GSK",
    baseName: "Ibuprofen",
    variants: ["200mg Tablet", "400mg Tablet"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Low",
    baseUsed: 30,
  },
  {
    category: "Medicines",
    subcategory: "Antipyretics",
    type: "Paracetamol",
    brand: "Mankind",
    baseName: "Dolo",
    variants: ["650mg Tablet"],
    demandStatus: "Surging",
    inventoryStatus: "At Risk",
    expiryRisk: "Medium",
    baseUsed: 50,
  },

  // MEDICINES – Gastro / Antacids
  {
    category: "Medicines",
    subcategory: "Gastro",
    type: "Proton Pump Inhibitors",
    brand: "Abbott",
    baseName: "Pantoprazole",
    variants: ["40mg Tablet"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Low",
    baseUsed: 28,
  },
  {
    category: "Medicines",
    subcategory: "Gastro",
    type: "Antacids",
    brand: "Abbott",
    baseName: "Digene",
    variants: ["Chewable Tablet", "Gel 200ml"],
    demandStatus: "Stable",
    inventoryStatus: "Overstocked",
    expiryRisk: "Low",
    baseUsed: 25,
  },

  // MEDICINES – Vitamins
  {
    category: "Medicines",
    subcategory: "Vitamins",
    type: "Vitamin C",
    brand: "Himalaya",
    baseName: "Vit C",
    variants: ["500mg Tablet", "1000mg Tablet"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Low",
    baseUsed: 22,
  },
  {
    category: "Medicines",
    subcategory: "Vitamins",
    type: "Calcium",
    brand: "Cipla",
    baseName: "Calcium-D3",
    variants: ["500mg Tablet"],
    demandStatus: "Declining",
    inventoryStatus: "Overstocked",
    expiryRisk: "Medium",
    baseUsed: 18,
  },

  // CONSUMABLES – Syringes / Masks / Gloves
  {
    category: "Consumables",
    subcategory: "Syringes",
    type: "Insulin Syringe",
    brand: "BD",
    baseName: "Insulin Syringe",
    variants: ["0.5ml", "1ml"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Low",
    baseUsed: 40,
  },
  {
    category: "Consumables",
    subcategory: "Masks",
    type: "Respiratory Masks",
    brand: "3M",
    baseName: "N95 Mask",
    variants: ["N95", "Triple Layer"],
    demandStatus: "Surging",
    inventoryStatus: "Overstocked",
    expiryRisk: "Low",
    baseUsed: 32,
  },
  {
    category: "Consumables",
    subcategory: "Gloves",
    type: "Examination Gloves",
    brand: "Medline",
    baseName: "Nitrile Gloves",
    variants: ["Small", "Medium", "Large"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Low",
    baseUsed: 26,
  },

  // DIAGNOSTICS – Glucometers, BP Monitors
  {
    category: "Diagnostics",
    subcategory: "Glucometers",
    type: "Test Strips",
    brand: "Accu-Chek",
    baseName: "Accu-Chek Strips",
    variants: ["Pack of 50", "Pack of 100"],
    demandStatus: "Stable",
    inventoryStatus: "At Risk",
    expiryRisk: "Medium",
    baseUsed: 16,
  },
  {
    category: "Diagnostics",
    subcategory: "BP Monitors",
    type: "Home Devices",
    brand: "Omron",
    baseName: "BP Monitor",
    variants: ["Standard", "With Bluetooth"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Low",
    baseUsed: 10,
  },

  // WELLNESS – Supplements & Nutrition
  {
    category: "Wellness",
    subcategory: "Supplements",
    type: "Protein",
    brand: "Nestle",
    baseName: "Protein Powder",
    variants: ["200g Tin", "400g Tin"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Medium",
    baseUsed: 20,
  },
  {
    category: "Wellness",
    subcategory: "Supplements",
    type: "Multivitamins",
    brand: "Himalaya",
    baseName: "Daily Multivit",
    variants: ["30 Tabs", "60 Tabs"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Low",
    baseUsed: 18,
  },

  // BABY CARE
  {
    category: "Baby Care",
    subcategory: "Baby Nutrition",
    type: "Infant Formula",
    brand: "Nestle",
    baseName: "Lactogen",
    variants: ["Stage 1", "Stage 2"],
    demandStatus: "Stable",
    inventoryStatus: "Healthy",
    expiryRisk: "Medium",
    baseUsed: 24,
  },
  {
    category: "Baby Care",
    subcategory: "Skin Care",
    type: "Baby Lotion",
    brand: "Johnson's",
    baseName: "Baby Lotion",
    variants: ["100ml", "200ml"],
    demandStatus: "Stable",
    inventoryStatus: "Overstocked",
    expiryRisk: "Low",
    baseUsed: 14,
  },
];

// Flatten templates into concrete products
let idCounter = 1;

export const products = templates.flatMap((tpl) =>
  tpl.variants.map((variant, idx) => {
    const usedBase = Math.max(8, tpl.baseUsed - idx * 3);
    const journey = makeJourney(usedBase);
    const { demandTrend, inventoryTrend } = makeTrends(usedBase);

    const currentStock = journey.daily.stored * 2;
    const reorderPoint = journey.daily.used * 3;
    const daysToExpiry = 30 + idx * 20;

    const confidence = 80 + Math.min(18, Math.round(Math.random() * 12));

    return {
      id: idCounter++,
      name: `${tpl.baseName} ${variant}`,
      category: tpl.category,
      subcategory: tpl.subcategory,
      type: tpl.type,
      brand: tpl.brand,
      hub: HUB_NAME,

      demandStatus: tpl.demandStatus,
      inventoryStatus: tpl.inventoryStatus,
      expiryRisk: tpl.expiryRisk,

      currentStock,
      reorderPoint,
      daysToExpiry,
      supplier: tpl.brand,
      confidence,

      demandTrend,
      inventoryTrend,
      journey,

      insights: `${tpl.category} / ${tpl.subcategory} – ${tpl.type} | ${tpl.brand}`,
    };
  })
);

export const pharmacyData = {
  hub: HUB_NAME,
  stores: STORE_NAMES,
  products: products,
};

