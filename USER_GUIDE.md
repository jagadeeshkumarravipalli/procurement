# User Guide - Key Features

## 🎯 Overview Tab - Portfolio Analysis at a Glance

### What's Here?
- **Time-based heatmaps** showing all products' demand and inventory trends
- **Two view modes**: Demand Trends | Inventory Trends
- **Four time periods**: Hourly | Daily | Weekly | Monthly
- **Unified color scale** for easy interpretation

### How to Use
1. Select heatmap view (Demand or Inventory)
2. Choose time period (Hourly/Daily/Weekly/Monthly)
3. See intensity/level of each product across time
4. Use legend to interpret colors

### Color Meanings
- 🟢 **Green**: Low/Safe - No action needed
- 🟡 **Lime**: Moderate/Adequate - Normal operations
- 🟠 **Yellow**: Medium/Monitor - Keep an eye
- 🔶 **Orange**: High/Alert - Requires attention
- 🔴 **Red**: Peak/Critical - Immediate action needed

---

## 📦 Inventory Tab - Product Management & Feedback

### What's Here?
- **Complete product list** with AI-generated labels
- **Filter options**: All Items | Critical | Surging | Expiry Risk
- **Editable fields**: Click pencil icon to correct AI labels
- **Human feedback loop**: Your edits train the AI

### Editable Labels
Each product has 3 AI-generated fields you can correct:

1. **Demand Status** - Click edit to update
   - Surging (high demand)
   - Stable (consistent demand)
   - Declining (dropping demand)

2. **Inventory Status** - Click edit to update
   - Healthy (good stock)
   - Critical (immediate action needed)
   - At Risk (low but manageable)
   - Overstocked (excess stock)

3. **Expiry Risk** - Click edit to update
   - High (expires soon)
   - Medium (moderate shelf life)
   - Low (long shelf life)

### How to Edit
1. Click the pencil icon (✏️) next to any label
2. Type the corrected value
3. Click save (✓) or cancel (✗)
4. Changes save immediately and propagate to all tabs

### Filters in Action
- **All Items**: See all 8 products
- **Critical**: Products with Critical inventory or High expiry risk
- **Surging**: Products with rising demand
- **Expiry Risk**: Products with High or Medium expiry risk

---

## 📊 Heatmaps Tab - Trend Analysis

### What's Here?
- **Demand Intensity Heatmap**: Shows how demand varies over time
- **Inventory Level Heatmap**: Shows inventory fluctuations
- **Time-based analysis**: Compare patterns across hourly/daily/weekly/monthly
- **Same color scale as Overview tab**: Consistent interpretation

### How to Use
1. Choose view: Demand Trends or Inventory Trends
2. Select time period (Hourly/Daily/Weekly/Monthly)
3. Scan the table for color patterns
4. Red (critical) cells need attention
5. Green (safe) cells are stable

### Example Analysis
- **High red in Demand, Low stock in Inventory** → Reorder needed
- **Low demand (green), High inventory (green)** → Stable situation
- **Consistent patterns** → Product performs predictably

---

## 🛣️ Product Journey Tab - Supply Chain Flow

### What's Here?
- **Category-based filtering** (Seafood, Vegetables, Meat, etc.)
- **Product search** across selected category
- **5-stage product flow**: Inbound → Ordered → Received → Stored → Sold
- **Time-based analysis**: Daily | Weekly | Monthly | Yearly
- **Loss calculation**: Shows where products are lost in the supply chain

### Navigation Features

#### 1. Category Filter
- Click category button to filter products
- "All Categories" to see everything
- Reduces loading, focuses on relevant items

#### 2. Search
- Search across selected category (or all if no category selected)
- Real-time filtering

#### 3. Time Period
- **Daily**: Today's product flow
- **Weekly**: This week's movement
- **Monthly**: This month's totals
- **Yearly**: Annual volumes

### Understanding the Bubbles
Each stage shows:
- **Number**: Count of units (larger bubbles = more units)
- **Color**: Stage indicator
  - Blue: Inbound supplies
  - Orange: Ordered quantities
  - Green: Received stock
  - Purple: Stored inventory
  - Red: Sold products

### Loss Analysis
Below each product, you'll see loss percentages:
- **Inbound to Ordered**: % lost in ordering process
- **Ordered to Received**: % lost in receiving
- **Received to Stored**: % lost during storage
- **Stored to Sold**: % lost before sale

### Example
If Salmon shows:
- Inbound: 45 units
- Loss to Ordered: 10% (4.5 units)
- Result: 40 units ordered

This helps identify where supply chain inefficiencies occur.

---

## 🎨 Color Scheme Across All Tabs

### Consistent Color Meaning (0-100 Scale)

| Color | Range | Demand Meaning | Inventory Meaning |
|-------|-------|---|---|
| 🟢 Green | 0-40% | Low Demand | Safe Stock |
| 🟡 Lime | 40-60% | Moderate Demand | Adequate Stock |
| 🟠 Yellow | 60-75% | Medium Demand | Monitor Stock |
| 🔶 Orange | 75-90% | High Demand | Alert - Low Stock |
| 🔴 Red | 90-100% | Peak Demand | Critical - Act Now |

### Where Colors Appear
- Overview tab heatmaps
- Heatmaps tab tables
- Status badges in Inventory tab
- All use same scale for consistency

---

## 💡 Pro Tips

### Tip 1: Use Categories to Reduce Clutter
Product Journey tab can be overwhelming with all 8 products. Use category filters to focus on similar items.

### Tip 2: Correct AI Labels Regularly
The more you edit AI-generated labels, the better the system learns. Your feedback improves accuracy over time.

### Tip 3: Compare Time Periods
Looking at the same product across different time periods (hourly → daily → weekly) reveals patterns:
- Hourly: spot intra-day variations
- Daily: see day-of-week patterns
- Weekly: identify week-to-week trends
- Monthly: observe seasonal patterns

### Tip 4: Look for Correlations
In Overview tab, compare demand (high) with inventory (low) to identify reorder opportunities.

### Tip 5: Use Filters Wisely
In Inventory tab:
- Critical filter: Act on urgent items first
- Surging filter: Growth opportunities
- Expiry filter: Prevent waste

---

## 🔄 Data Interlink Example

Here's how the same product data flows through all tabs:

### Salmon (Seafood category)
1. **Overview Tab** → See demand surge (red heatmap) at specific hours
2. **Inventory Tab** → Check current stock (15 units, critical status)
3. **Heatmaps Tab** → Confirm demand spike in hourly view
4. **Product Journey** → Review supply chain efficiency (flow from inbound to sold)

**Action**: The red color in Overview (high demand) + Critical status in Inventory suggests immediate reorder needed. Product Journey shows where bottlenecks occur.

---

## 📱 Responsive Design

All features work on:
- ✅ Desktop (full experience)
- ✅ Tablet (optimized layout)
- ✅ Mobile (stacked layout)

Category filters and heatmaps adapt to screen size for best viewing.

---

## ❓ Troubleshooting

### Edits Not Saving?
- Ensure you click the save button (✓) after typing
- Check that text is visible in input field before saving

### Heatmap Not Showing Data?
- Verify time period is selected (should be highlighted in blue)
- Check that view mode is selected (Demand or Inventory)

### Category Filter Shows Nothing?
- Try "All Categories" to reset
- Check that products exist in selected category
- Use search to find specific product

---

## 🚀 Next Steps

1. **Review Overview**: Check portfolio health across time periods
2. **Validate Inventory**: Correct any inaccurate AI labels
3. **Analyze Heatmaps**: Understand demand-inventory relationships
4. **Explore Journey**: Identify supply chain optimization opportunities
5. **Provide Feedback**: Edit labels to improve AI accuracy

---

**Happy Analyzing! 📊**
