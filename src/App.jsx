import { useState, useEffect } from "react";
import "./App.css";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";

import { Line, Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

function App() {
  // Sanitize input to allow only numbers and a single decimal point, with max 2 decimals
  const sanitizeDecimalInput = (value) => {
    value = value.replace(/[^0-9.]/g, "");
    value = value.replace(/(\..*)\./g, "$1");
    value = value.replace(/(\.\d{2}).+$/, "$1");
    return value;
  };

  // State
  const [balance, setBalance] = useState("");
  const [rate, setRate] = useState("");
  const [term, setTerm] = useState("30");

  const [includeHousingCosts, setIncludeHousingCosts] = useState(false);
  const [taxes, setTaxes] = useState("");
  const [insurance, setInsurance] = useState("");
  const [hoa, setHoa] = useState("");
  const [pmi, setPmi] = useState("");

  // New Field
  const [utilities, setUtilities] = useState("");

  const [output, setOutput] = useState("");
  const [schedule, setSchedule] = useState([]);
  const [prevState, setPrevState] = useState(null);

  const [showChart, setShowChart] = useState(false);
  const [activeChartTab, setActiveChartTab] = useState("payments");

  const [theme, setTheme] = useState("dark");

  // Chart Features
  const [abbreviateYAxis, setAbbreviateYAxis] = useState(false);
  
  // Theme-based chart colors
  const chartTheme =
    theme === "dark"
      ? {
          text: "#ffffff",
          grid: "rgba(255,255,255,0.2)",
          background: "#1e1e1e",
        }
      : {
          text: "#000000",
          grid: "rgba(0,0,0,0.1)",
          background: "#ffffff",
        };

  useEffect(() => {
    document.body.setAttribute("data-theme", theme);
  }, [theme]);

  // Calculate 
  const calculate = () => {
    setPrevState({
      balance,
      rate,
      term,
      includeHousingCosts,
      taxes,
      insurance,
      hoa,
      pmi,
      utilities,
      output,
      schedule,
      showChart,
      activeChartTab,
    });

    const P = Number(balance);
    const r = Number(rate) / 100 / 12;
    const n = Number(term) * 12;

    if (!P || !r || !n) {
      setOutput("Please enter valid values.");
      return;
    }

    const M = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

    const monthlyTaxes = includeHousingCosts ? Number(taxes) / 12 || 0 : 0;
    const monthlyInsurance = includeHousingCosts ? Number(insurance) / 12 || 0 : 0;
    const monthlyHoa = includeHousingCosts ? Number(hoa) || 0 : 0;
    const monthlyPmi = includeHousingCosts ? Number(pmi) || 0 : 0;
    const monthlyUtilities = includeHousingCosts ? Number(utilities) || 0 : 0;

    const totalMonthly =
      M +
      monthlyTaxes +
      monthlyInsurance +
      monthlyHoa +
      monthlyPmi +
      monthlyUtilities;

    // Critical for Tests
    setOutput(
      `$${includeHousingCosts ? totalMonthly.toFixed(2) : M.toFixed(2)} is your payment`
    );

    let remaining = P;
    const rows = [];

    for (let i = 1; i <= n; i++) {
      const interest = remaining * r;
      const principal = M - interest;
      remaining -= principal;

      rows.push({
        month: i,
        payment: includeHousingCosts ? totalMonthly : M,
        interest,
        principal,
        taxes: monthlyTaxes,
        insurance: monthlyInsurance,
        hoa: monthlyHoa,
        pmi: monthlyPmi,
        utilities: monthlyUtilities,
        balance: Math.max(remaining, 0),
      });
    }

    setSchedule(rows);
  };

  // Clear and Undo Functions
  const clearAll = () => {
    setBalance("");
    setRate("");
    setTerm("30");
    setIncludeHousingCosts(false);
    setTaxes("");
    setInsurance("");
    setHoa("");
    setPmi("");
    setUtilities("");
    setOutput("");
    setSchedule([]);
    setPrevState(null);
    setShowChart(false);
    setActiveChartTab("line");
    setAbbreviateYAxis(false);
  };

  const undoLast = () => {
    if (!prevState) return;

    setBalance(prevState.balance);
    setRate(prevState.rate);
    setTerm(prevState.term);
    setIncludeHousingCosts(prevState.includeHousingCosts);
    setTaxes(prevState.taxes);
    setInsurance(prevState.insurance);
    setHoa(prevState.hoa);
    setPmi(prevState.pmi);
    setUtilities(prevState.utilities);
    setOutput(prevState.output);
    setSchedule(prevState.schedule);
    setShowChart(prevState.showChart);
    setActiveChartTab(prevState.activeChartTab);
  };

  // Summary Calculations
  const labels = schedule.map((r) => r.month);
  const principalData = schedule.map((r) => r.principal);
  const interestData = schedule.map((r) => r.interest);
  const balanceData = schedule.map((r) => r.balance);

  const totalPrincipal = principalData.reduce((a, b) => a + b, 0);
  const totalInterest = interestData.reduce((a, b) => a + b, 0);
  const totalCost = totalPrincipal + totalInterest;

  const payoffDate = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + Number(term));
    return d.toLocaleDateString();
  })();

  // Y-Axis Formatting
  const formatAbbrev = (value) => {
    const num = Number(value);

    if (num === 0) return "$0";

    if (num >= 1_000_000) {
      const v= num / 1_000_000;
      return `$${v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)}M`;
    }

    if (num >= 1_000) {
      const v = num / 1_000;
      return `$${v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)}K`;
    }

    return `$${num.toLocaleString()}`;
  };

  const yAxisTickFormatter = (value) => {
    if (abbreviateYAxis) return formatAbbrev(value);
    return `$${Number(value).toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })}`;
  };

  // Dynamic Scaling
const paymentMin =
  principalData.length > 0 && interestData.length > 0
    ? Math.min(...principalData, ...interestData) * 0.9
    : 0;

const paymentMax =
  principalData.length > 0 && interestData.length > 0
    ? Math.max(...principalData, ...interestData) * 1.1
    : 1;

// Remove zero and protect against empty arrays
const filteredBalance = balanceData.filter(v => v > 0);

const balanceMin =
  filteredBalance.length > 0
    ? Math.min(...filteredBalance) * 0.9
    : 0;

const balanceMax =
  filteredBalance.length > 0
    ? Math.max(...filteredBalance) * 1.1
    : 1;

  return (
    <>
      <h1>Mortgage Calculator</h1>

      {/* Form Container */}
      <div className="form-container">

        {/* Loan Balance */}
        <div className="form-row">
          <label htmlFor="balance">Loan Balance</label>
          <input
            id="balance"
            name="balance"
            type="text"
            data-testid="balance"
            value={balance}
            onChange={(e) => setBalance(sanitizeDecimalInput(e.target.value))}
          />
        </div>

        {/* Interest Rate */}
        <div className="form-row">
          <label htmlFor="rate">Interest Rate (%)</label>
          <input
            id="rate"
            name="rate"
            type="text"
            data-testid="rate"
            value={rate}
            onChange={(e) => setRate(sanitizeDecimalInput(e.target.value))}
          />
        </div>

        {/* Loan Term */}
        <div className="form-row">
          <label htmlFor="term">Loan Term (years)</label>
          <select
            id="term"
            name="term"
            data-testid="term"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          >
            <option value="15">15</option>
            <option value="30">30</option>
          </select>
        </div>

        {/* Include Housing Costs */}
        <div className="form-row toggle-row">
          <label htmlFor="includeHousingCosts">Include Housing Costs?</label>
          <label className="switch">
            <input
              id="includeHousingCosts"
              name="includeHousingCosts"
              type="checkbox"
              checked={includeHousingCosts}
              onChange={(e) => setIncludeHousingCosts(e.target.checked)}
            />
            <span className="slider"></span>
          </label>
        </div>

        {/* Housing Cost Inputs */}
        {includeHousingCosts && (
          <>
            <div className="form-row">
              <label htmlFor="taxes">Property Taxes (annual)</label>
              <input
                id="taxes"
                name="taxes"
                type="text"
                value={taxes}
                onChange={(e) => setTaxes(sanitizeDecimalInput(e.target.value))}
              />
            </div>

            <div className="form-row">
              <label htmlFor="insurance">Insurance (annual)</label>
              <input
                id="insurance"
                name="insurance"
                type="text"
                value={insurance}
                onChange={(e) =>
                  setInsurance(sanitizeDecimalInput(e.target.value))
                }
              />
            </div>

            <div className="form-row">
              <label htmlFor="hoa">HOA (monthly)</label>
              <input
                id="hoa"
                name="hoa"
                type="text"
                value={hoa}
                onChange={(e) => setHoa(sanitizeDecimalInput(e.target.value))}
              />
            </div>

            <div className="form-row">
              <label htmlFor="pmi">PMI (monthly)</label>
              <input
                id="pmi"
                name="pmi"
                type="text"
                value={pmi}
                onChange={(e) => setPmi(sanitizeDecimalInput(e.target.value))}
              />
            </div>

            <div className="form-row">
              <label htmlFor="utilities">Utilities (monthly)</label>
              <input
                id="utilities"
                name="utilities"
                type="text"
                value={utilities}
                onChange={(e) =>
                  setUtilities(sanitizeDecimalInput(e.target.value))
                }
              />
            </div>
          </>
        )}

        {/* Show Chart */}
        <div className="form-row toggle-row">
          <label htmlFor="showChart">Show Chart</label>
          <label className="switch">
            <input
              id="showChart"
              name="showChart"
              type="checkbox"
              checked={showChart}
              onChange={(e) => setShowChart(e.target.checked)}
            />
            <span className="slider"></span>
          </label>
        </div>

        {/* Dark Mode */}
        <div className="form-row toggle-row">
          <label htmlFor="darkMode">Dark Mode</label>
          <label className="switch">
            <input
              id="darkMode"
              name="darkMode"
              type="checkbox"
              checked={theme === "dark"}
              onChange={() =>
                setTheme(theme === "light" ? "dark" : "light")
              }
            />
            <span className="slider"></span>
          </label>
        </div>

        {/* Abbrev. Chart Y-Axis */}
        <div className="form-row toggle-row">
          <label htmlFor="abbreviateYAxis">Abrev. Chart Y-Axis?</label>
          <label className="switch">
            <input
              id="abbreviateYAxis"
              name="abbreviateYAxis"
              type="checkbox"
              checked={abbreviateYAxis}
              onChange={() => setAbbreviateYAxis(!abbreviateYAxis)}
            />
            <span className="slider"></span>
          </label>
        </div>

        {/* Calculate Button */}
        <button data-testid="submit" onClick={calculate}>
          Calculate
        </button>

        {/* Clear + Undo */}
        <div className="button-row">
          <button className="clear-btn" onClick={clearAll}>
            Clear
          </button>
          <button className="undo-btn" onClick={undoLast} disabled={!prevState}>
            Undo
          </button>
        </div>
      </div>

      {/* Output */}
      <div data-testid="output" id="output">
        {output}
      </div>
      {/* Loan Summary*/}
      {schedule.length > 0 && (
        <>
          <div className="summary-card">
            <h2>Loan Summary</h2>

            <div className="summary-row">
              <span>Total Principal Paid:</span>
              <strong>
                $
                {totalPrincipal.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </div>

            <div className="summary-row">
              <span>Total Interest Paid:</span>
              <strong>
                $
                {totalInterest.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </div>

            <div className="summary-row">
              <span>Total Cost of Loan:</span>
              <strong>
                $
                {totalCost.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </div>

            <div className="summary-row">
              <span>Payoff Date:</span>
              <strong>{payoffDate}</strong>
            </div>
          </div>

          {/* Places Chart Above Table */}
          {showChart && (
            <div className="results-layout">
              <div className="charts-panel">
                <div className="chart-tabs">
                  <button
                    className={activeChartTab === "payments" ? "tab active" : "tab"}
                    onClick={() => setActiveChartTab("payments")}
                  >
                    Payments
                  </button>

                  <button
                    className={activeChartTab === "balance" ? "tab active" : "tab"}
                    onClick={() => setActiveChartTab("balance")}
                  >
                    Balance
                  </button>

                  <button
                    className={activeChartTab === "donut" ? "tab active" : "tab"}
                    onClick={() => setActiveChartTab("donut")}
                  >
                    Donut
                  </button>
                </div>

                <div className="chart-wrapper">
                  <div className="chart-container glass">
                    {/* Line Chart for Payments */}
                    {activeChartTab === "payments" && (
                      <Line
                        width={800}
                        height={400}
                        data={{
                          labels,
                          datasets: [
                            {
                              label: "Principal",
                              data: principalData,
                              borderColor: "#4caf50",
                              borderWidth: 3,
                              yAxisID: "paymentAxis",
                            },
                            {
                              label: "Interest",
                              data: interestData,
                              borderColor: "#f44336",
                              borderWidth: 3,
                              yAxisID: "paymentAxis",
                            },
                          ],
                        }}
                        options={{
                          responsive: false,
                          maintainAspectRatio: false,

                          animation: false,
                          responsiveAnimationDuration: 0,
                          resizeDelay: 0,

                          transitions: {
                            active: { animation: { duration: 0 }},
                            resize: { animation: { duration: 0 }},
                          },
                          plugins: {
                            legend: { labels: { color: chartTheme.text } },
                            tooltip: {
                              callbacks: {
                                label: (context) => {
                                  const label = context.dataset.label || "";
                                  const value = Number(
                                    context.raw
                                  ).toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  });
                                  return `${label}: $${value}`;
                                },
                              },
                            },
                          },

                          hover: {
                            mode: "nearest",
                            intersect: false,
                          },

                          elements: {
                            line: { borderWidth: 3 },
                            point: {
                              radius: 4,
                              hoverRadius: 7,
                              backgroundColor: "#ffffff",
                              borderWidth: 2,
                            },
                          },

                          scales: {
                            paymentAxis: {
                              type: "linear",
                              position: "left",
                              min: paymentMin,
                              max: paymentMax,
                              ticks: {
                                color: chartTheme.text,
                                callback: (value) => yAxisTickFormatter(value),
                              },
                              grid: { color: chartTheme.grid },
                            },

                            balanceAxis: {
                              type: "linear",
                              position: "right",
                              min: balanceMin,
                              max: balanceMax,
                              ticks: {
                                color: chartTheme.text,
                                callback: (value) => yAxisTickFormatter(value),
                              },
                              grid: { display: false },
                            },

                            x: {
                              ticks: { color: chartTheme.text },
                              grid: { color: chartTheme.grid },
                            },
                          },
                        }}
                      />
                    )}

                    {/* Balance Chart */}
                    {activeChartTab === "balance" && (
                      <Line
                        width={800}
                        height={400}
                        data={{
                          labels,
                          datasets: [
                            {
                              label: "Balance",
                              data: balanceData,
                              borderColor: "#2196f3",
                              borderWidth: 4,
                              yAxisID: "balanceAxis",
                            },
                          ],
                        }}
                        options={{
                          responsive: false,
                          maintainAspectRatio: false,

                          animation: false,
                          responsiveAnimationDuration: 0,
                          resizeDelay: 0,

                          transitions: {
                            active: { animation: { duration: 0 }},
                            resize: { animation: { duration: 0 }},
                          },
                          plugins: {
                            legend: { labels: { color: chartTheme.text } },
                            tooltip: {
                              callbacks: {
                                label: (context) => {
                                  const label = context.dataset.label || "";
                                  const value = Number(
                                    context.raw
                                  ).toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  });
                                  return `${label}: $${value}`;
                                },
                              },
                            },
                          },
                          scales: {
                            balanceAxis: {
                              type: "linear",
                              position: "left",
                              min: balanceMin,
                              max: balanceMax,
                              ticks: {
                                color: chartTheme.text,
                                callback: (value) => yAxisTickFormatter(value),
                              },
                              grid: { color: chartTheme.grid },
                            },
                            x: {
                              ticks: { color: chartTheme.text },
                              grid: { color: chartTheme.grid },
                            },
                          },
                        }}
                      />
                    )}

                    {/* Donut Chart */}
                    {activeChartTab === "donut" && (
                      <Doughnut
                        width={800}
                        height={400}
                        data={{
                          labels: ["Total Principal", "Total Interest"],
                          datasets: [
                            {
                              data: [totalPrincipal, totalInterest],
                              backgroundColor: ["#4caf50", "#f44336"],
                            },
                          ],
                        }}
                        options={{
                          responsive: false,
                          maintainAspectRatio: false,

                          animation: false,
                          responsiveAnimationDuration: 0,
                          resizeDelay: 0,

                          transitions: {
                            active: { animation: { duration: 0 }},
                            resize: { animation: { duration: 0 }},
                          },
                          plugins: {
                            legend: { labels: { color: chartTheme.text } },
                            tooltip: {
                              callbacks: {
                                label: (context) => {
                                  const label = context.dataset.label || "";
                                  const value = Number(
                                    context.raw
                                  ).toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  });
                                  return `${label}: $${value}`;
                                },
                              },
                            },
                          },
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="table-panel">
            <table className="amort-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Payment</th>
                  <th>Interest</th>
                  <th>Principal</th>

                  {includeHousingCosts && (
                    <>
                      <th>Prop. Taxes</th>
                      <th>Insurance</th>
                      <th>HOA</th>
                      <th>PMI</th>
                      <th>Utilities</th>
                    </>
                  )}

                  <th>Balance</th>
                </tr>
              </thead>

              <tbody>
                {schedule.map((row) => (
                  <tr key={row.month}>
                    <td>{row.month}</td>

                    <td>
                      $
                      {Number(row.payment.toFixed(2)).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>

                    <td>
                      $
                      {Number(row.interest.toFixed(2)).toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>

                    <td>
                      $
                      {Number(row.principal.toFixed(2)).toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>

                    {includeHousingCosts && (
                      <>
                        <td>
                          $
                          {Number(row.taxes.toFixed(2)).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2 }
                          )}
                        </td>

                        <td>
                          $
                          {Number(row.insurance.toFixed(2)).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2 }
                          )}
                        </td>

                        <td>
                          $
                          {Number(row.hoa.toFixed(2)).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2 }
                          )}
                        </td>

                        <td>
                          $
                          {Number(row.pmi.toFixed(2)).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2 }
                          )}
                        </td>

                        <td>
                          $
                          {Number(row.utilities.toFixed(2)).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2 }
                          )}
                        </td>
                      </>
                    )}

                    <td>
                      $
                      {Number(row.balance.toFixed(2)).toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

export default App;
