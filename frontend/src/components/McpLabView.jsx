import { useState, useEffect } from "react";
import {
  RefreshCw,
  CheckCircle2,
  XCircle,
  Wrench,
  ShieldCheck,
  Activity,
  Lock,
  Trash2
} from "lucide-react";
import { fetchMcpTools, fetchEvaluationReport } from "../utils/api";

function McpLabView({ toolHistory = [], engine = "mcp-direct", onClearHistory }) {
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
  const tools = toolsData?.tools || [];
  const connected = !error && tools.length > 0;

  return (
    <div className="lab-view">
      <div className="section-head-row">
        <div>
          <h2>MCP & Evaluation Console</h2>
          <p>
            Authenticated Streamable HTTP MCP server on <code className="mono">/mcp</code>, live tool execution log, and evaluation verification.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadAll} disabled={loading}>
          <RefreshCw size={14} />
          <span>{loading ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {loading && <div className="state-message">Querying live MCP server...</div>}
      {error && <div className="state-message error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="status-cards-grid">
            <div className="console-stat-card">
              <span className="console-stat-label">MCP Connection</span>
              <strong className="console-stat-value">
                <span className="status-dot-live" aria-hidden="true" />
                <span>{connected ? "Connected" : "Offline"}</span>
              </strong>
              <span className="console-stat-note">Streamable HTTP transport</span>
            </div>

            <div className="console-stat-card">
              <span className="console-stat-label">Auth Status</span>
              <strong className="console-stat-value">
                <Lock size={17} />
                <span>Bearer</span>
              </strong>
              <span className="console-stat-note">Timing-safe token handshake</span>
            </div>

            <div className="console-stat-card">
              <span className="console-stat-label">MCP & Security</span>
              <strong className="console-stat-value num">
                {summary ? `${summary.mcpPassed} / ${summary.mcpTotal}` : "—"}
              </strong>
              <span className="console-stat-note">Verified tool checks</span>
            </div>

            <div className="console-stat-card">
              <span className="console-stat-label">Intent Evaluation</span>
              <strong className="console-stat-value num">
                {summary ? `${summary.intentsPassed} / ${summary.intentsTotal}` : "—"}
              </strong>
              <span className="console-stat-note">
                Engine: {report?.engine || engine}
              </span>
            </div>
          </div>

          {/* Registered MCP Tools */}
          <section className="lab-section">
            <div className="lab-section-head">
              <div className="lab-section-title">
                <Wrench size={17} />
                <h3>Registered MCP Tools ({tools.length})</h3>
              </div>
            </div>
            <p className="lab-sub">
              Retrieved live through the authenticated MCP client handshake with Zod-validated input schemas.
            </p>
            <div className="tools-grid">
              {tools.map((tool) => {
                const props = Object.keys(tool.inputSchema?.properties || {});
                return (
                  <div className="mcp-tool-card" key={tool.name}>
                    <div className="tool-name-row">
                      <code className="mono tool-name">{tool.name}</code>
                    </div>
                    <p>{tool.description}</p>
                    <div className="tool-params mono">
                      Inputs: {props.length ? props.join(", ") : "none"}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Live Session Tool Execution History */}
          <section className="lab-section">
            <div className="lab-section-head">
              <div className="lab-section-title">
                <Activity size={17} />
                <h3>Session Tool Execution History ({toolHistory.length})</h3>
              </div>
              {toolHistory.length > 0 && (
                <button
                  type="button"
                  className="btn-text-muted"
                  onClick={onClearHistory}
                  style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                >
                  <Trash2 size={13} />
                  <span>Clear log</span>
                </button>
              )}
            </div>
            <p className="lab-sub">
              Real-time trace of MCP tool calls executed by Genie Chat during your current browser session.
            </p>

            {toolHistory.length === 0 ? (
              <div className="empty-panel" style={{ padding: "24px 16px" }}>
                <p>No tool calls recorded in this session yet. Send a message in Genie Chat to inspect live MCP tool execution.</p>
              </div>
            ) : (
              <div className="eval-table-wrap" style={{ marginTop: 0 }}>
                <table className="eval-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Tool</th>
                      <th>Status</th>
                      <th>Summary</th>
                    </tr>
                  </thead>
                  <tbody>
                    {toolHistory.map((entry) => (
                      <tr key={entry.id}>
                        <td className="mono" style={{ whiteSpace: "nowrap" }}>
                          {new Date(entry.timestamp).toLocaleTimeString()}
                        </td>
                        <td>
                          <code className="mono tool-name">{entry.name}</code>
                        </td>
                        <td>
                          <span className={entry.status === "failed" ? "eval-fail" : "eval-pass"}>
                            {entry.status === "failed" ? (
                              <XCircle size={14} />
                            ) : (
                              <CheckCircle2 size={14} />
                            )}
                            {entry.status === "failed" ? "Error" : "Pass"}
                          </span>
                        </td>
                        <td>{entry.error || entry.summary || entry.prompt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Security & Evaluation Results */}
          {summary && (
            <section className="lab-section">
              <div className="lab-section-head">
                <div className="lab-section-title">
                  <ShieldCheck size={17} />
                  <h3>Evaluation & Security Verification</h3>
                </div>
                {report?.timestamp && (
                  <span className="console-stat-note">
                    Run date: {new Date(report.timestamp).toLocaleDateString()}
                  </span>
                )}
              </div>

              {mcpChecks.length > 0 && (
                <div className="eval-table-wrap">
                  <h4>Independent MCP Tool & Security Checks ({mcpChecks.length})</h4>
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
                          <td style={{ fontWeight: 600 }}>{check.name}</td>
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
