import { useState, useEffect } from "react";
import { RefreshCw, CheckCircle2, XCircle, Wrench, ShieldCheck } from "lucide-react";
import { fetchMcpTools, fetchEvaluationReport } from "../utils/api";

function McpLabView() {
  const [toolsData, setToolsData] = useState(null);
  const [evalData, setEvalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const [toolsRes, evalRes] = await Promise.all([
        fetchMcpTools(),
        fetchEvaluationReport()
      ]);
      setToolsData(toolsRes);
      setEvalData(evalRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [toolsRes, evalRes] = await Promise.all([
          fetchMcpTools(),
          fetchEvaluationReport()
        ]);
        if (!cancelled) {
          setToolsData(toolsRes);
          setEvalData(evalRes);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const report = evalData?.results;
  const summary = report?.summary;
  const cases = report?.intentResults || [];
  const mcpChecks = report?.mcpToolTests || [];

  return (
    <div className="lab-view">
      <div className="section-head-row">
        <div>
          <h2>MCP & Evaluation</h2>
          <p>
            Live authenticated Streamable HTTP tools on <code className="mono">/mcp</code> and verified evaluation outcomes.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadAll} disabled={loading}>
          <RefreshCw size={14} />
          <span>Refresh</span>
        </button>
      </div>

      {loading && <div className="state-message">Querying live MCP server...</div>}
      {error && <div className="state-message error">{error}</div>}

      {!loading && !error && (
        <>
          <section className="lab-section">
            <div className="lab-section-head">
              <Wrench size={16} />
              <h3>Registered MCP Tools ({toolsData?.tools?.length || 0})</h3>
            </div>
            <p className="lab-sub">
              Retrieved live via authenticated Bearer-token Streamable HTTP MCP client handshake.
            </p>
            <div className="tools-grid">
              {(toolsData?.tools || []).map((tool) => {
                const props = Object.keys(tool.inputSchema?.properties || {});
                return (
                  <div className="mcp-tool-card" key={tool.name}>
                    <code className="mono tool-name">{tool.name}</code>
                    <p>{tool.description}</p>
                    <div className="tool-params">
                      Inputs: {props.length ? props.join(", ") : "none"}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {summary && (
            <section className="lab-section">
              <div className="lab-section-head">
                <ShieldCheck size={16} />
                <h3>Latest Evaluation Results</h3>
              </div>

              <div className="summary-metrics">
                <div className="metric-block">
                  <span className="metric-label">Intent Cases</span>
                  <strong className="metric-val num">
                    {summary.intentsPassed} / {summary.intentsTotal}
                  </strong>
                  <span className="metric-note">passed</span>
                </div>
                <div className="metric-block">
                  <span className="metric-label">MCP Tool Checks</span>
                  <strong className="metric-val num">
                    {summary.mcpPassed} / {summary.mcpTotal}
                  </strong>
                  <span className="metric-note">passed</span>
                </div>
                <div className="metric-block">
                  <span className="metric-label">Engine</span>
                  <strong className="metric-val">{report.engine || "mcp-direct"}</strong>
                  <span className="metric-note">
                    {report.timestamp ? new Date(report.timestamp).toLocaleDateString() : ""}
                  </span>
                </div>
              </div>

              {mcpChecks.length > 0 && (
                <div className="eval-table-wrap">
                  <h4>Independent MCP Tool & Security Verification</h4>
                  <table className="eval-table">
                    <thead>
                      <tr>
                        <th>Check</th>
                        <th>Result</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mcpChecks.map((check) => (
                        <tr key={check.name}>
                          <td>{check.name}</td>
                          <td>
                            <span className={check.passed ? "eval-pass" : "eval-fail"}>
                              {check.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                              {check.passed ? "Pass" : "Fail"}
                            </span>
                          </td>
                          <td>{check.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {cases.length > 0 && (
                <div className="eval-table-wrap">
                  <h4>Intent Evaluation Cases ({cases.length})</h4>
                  <table className="eval-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>City</th>
                        <th>Request</th>
                        <th>Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cases.map((item) => (
                        <tr key={item.id}>
                          <td className="mono">{item.id}</td>
                          <td>{item.city || "—"}</td>
                          <td>{item.request}</td>
                          <td>
                            <span className={item.passed ? "eval-pass" : "eval-fail"}>
                              {item.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                              {item.passed ? "Pass" : "Fail"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default McpLabView;
