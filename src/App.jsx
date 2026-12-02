import { useEffect, useMemo, useState } from "react";
import data from "./data/dashboard_data.json";
import { DIM_FIELDS, filterRows, isFiltered } from "./lib/cube.mjs";
import { EUR, NUM } from "./lib/format.mjs";
import FilterBar from "./components/FilterBar.jsx";
import Overview from "./sections/Overview.jsx";
import Dimension from "./sections/Dimension.jsx";
import Products from "./sections/Products.jsx";
import Customers from "./sections/Customers.jsx";
import Forecast from "./sections/Forecast.jsx";
import Quality from "./sections/Quality.jsx";

// A section declares which dimensions it offers as filters.  A section with no
// `dims` reads a pre-aggregated block instead of the fact table, and says so on the
// page rather than showing filters that would not reach it.
const SECTIONS = [
  {
    group: "Task 1 · sales performance",
    items: [
      {
        id: "overview",
        label: "Overview",
        title: "Overall sales performance",
        subtitle: "Q1 net sales for each observed year, the movement between them and where it came from",
        dims: ["BusinessUnit", "Region", "Tier1"],
        render: (p) => <Overview {...p} />,
      },
      {
        id: "units",
        label: "Business units",
        title: "Business unit performance",
        subtitle: "Total sales by business unit for each year, and the year-on-year comparison",
        dims: ["Region", "Tier1"],
        render: (p) => (
          <Dimension
            {...p}
            dim="BusinessUnit"
            label="Business unit"
            note="sorted by the selected measure"
          />
        ),
      },
      {
        id: "regions",
        label: "Regions",
        title: "Regional performance",
        subtitle: "Total sales by customer region for each year, and the year-on-year comparison",
        dims: ["BusinessUnit", "Tier1"],
        render: (p) => (
          <Dimension
            {...p}
            dim="Region"
            label="Region"
            note="a large percentage on a small region is a small amount of money"
            caveat={
              <>
                Business unit and region are <b>close to the same variable</b>: two units are
                effectively single-region books. The two breakdowns are therefore not independent
                evidence, and a finding about one is largely a finding about the other.
              </>
            }
          />
        ),
      },
      {
        id: "managers",
        label: "Sales managers",
        title: "Sales manager performance",
        subtitle: "Total sales by customer sales manager for each year, and the year-on-year comparison",
        dims: ["BusinessUnit", "Region"],
        render: (p) => (
          <Dimension
            {...p}
            dim="SalesManager"
            label="Sales manager label"
            note="labels present in only one quarter have no prior-year base"
            caveat={
              <>
                The manager field is an <b>attribute of the customer</b>, not a measure of a person.
                Two values are not individuals, most labels sit almost entirely inside one business
                unit, and the extract carries no targets, territory potential, tenure or
                account-transfer history. <b>No manager ranking is published here</b>; the figures
                describe books of accounts.
              </>
            }
          />
        ),
      },
    ],
  },
  {
    group: "Task 3 · additional insights",
    items: [
      {
        id: "tiers",
        label: "Product tiers",
        title: "Product tier 1 performance",
        subtitle: "The six reporting categories across the three observed quarters",
        dims: ["BusinessUnit", "Region"],
        render: (p) => (
          <Dimension
            {...p}
            dim="Tier1"
            label="Product tier 1"
            note="sorted by the selected measure"
          />
        ),
      },
      {
        id: "products",
        label: "Product detail",
        title: "Product detail and line intensity",
        subtitle: "Where administrative volume and revenue separate, and the largest movers below tier 1",
        render: (p) => <Products {...p} />,
      },
      {
        id: "customers",
        label: "Customers",
        title: "The customer base",
        subtitle: "Active accounts, concentration, and which accounts produced the movement",
        render: (p) => <Customers {...p} />,
      },
    ],
  },
  {
    group: "Task 2 · forecast",
    items: [
      {
        id: "forecast",
        label: "March 2026 forecast",
        title: "Forecasting March 2026 by business unit and product tier",
        subtitle: "Eight methods compared, the selection rule, and the accuracy that followed",
        render: (p) => <Forecast {...p} />,
      },
    ],
  },
  {
    group: "Method",
    items: [
      {
        id: "quality",
        label: "Data preparation",
        title: "Data preparation and controls",
        subtitle: "What was done to the extract before any figure was produced",
        render: (p) => <Quality {...p} />,
      },
    ],
  },
];

const FLAT = SECTIONS.flatMap((g) => g.items);
const EMPTY = Object.fromEntries(Object.keys(DIM_FIELDS).map((d) => [d, []]));

function readTheme() {
  try {
    return localStorage.getItem("distag-theme") || "";
  } catch {
    return "";
  }
}

export default function App() {
  const [active, setActive] = useState("overview");
  const [filters, setFilters] = useState(EMPTY);
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme) root.setAttribute("data-theme", theme);
    else root.removeAttribute("data-theme");
    try {
      if (theme) localStorage.setItem("distag-theme", theme);
      else localStorage.removeItem("distag-theme");
    } catch {
      /* private browsing or blocked storage: the toggle still works for this visit */
    }
  }, [theme]);

  const section = FLAT.find((s) => s.id === active) || FLAT[0];
  const rows = useMemo(() => filterRows(data.cube, filters), [filters]);
  const filtered = isFiltered(data.cube, filters);
  const showFilters = Boolean(section.dims);

  const dark = theme === "dark";

  return (
    <div className="app">
      <aside className="rail">
        <div className="mark">
          Distag QCS
          <b>Sales performance &amp; forecast</b>
        </div>

        <nav className="nav" aria-label="Sections">
          {SECTIONS.map((group) => (
            <div key={group.group}>
              <div className="group">{group.group}</div>
              {group.items.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-current={active === item.id}
                  onClick={() => setActive(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="foot">
          <div>{NUM(data.meta.rows)} invoice lines</div>
          <div>{EUR(data.meta.net_sales)} net sales</div>
          <div>
            {data.meta.date_min} to {data.meta.date_max}
          </div>
          <div style={{ marginTop: 8 }}>Prepared by Mahum Maqbool</div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div>
            <h1>{section.title}</h1>
            <div className="sub">{section.subtitle}</div>
          </div>
          <div className="spacer" />
          {!showFilters ? (
            <span className="pill mute">whole extract · not filtered</span>
          ) : filtered ? (
            <span className="pill sel">filter active</span>
          ) : null}
          <button
            type="button"
            className="ghost"
            aria-pressed={dark}
            onClick={() => setTheme(dark ? "light" : "dark")}
            title="Switch between light and dark"
          >
            {dark ? "◑ Light" : "◐ Dark"}
          </button>
        </header>

        <div className="content">
          {showFilters ? (
            <FilterBar
              cube={data.cube}
              filters={filters}
              setFilters={setFilters}
              dims={section.dims}
            />
          ) : null}
          {section.render({ data, rows, filtered })}
        </div>
      </div>
    </div>
  );
}
