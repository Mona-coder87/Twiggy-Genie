require("dotenv").config();

const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const {
  StreamableHTTPClientTransport
} = require("@modelcontextprotocol/sdk/client/streamableHttp.js");

function getMcpConfig() {
  const token = process.env.MCP_AUTH_TOKEN;
  if (!token) {
    throw new Error("MCP_AUTH_TOKEN is missing from backend environment");
  }
  const port = Number(process.env.PORT) || 3000;
  const mcpUrl = process.env.MCP_SERVER_URL || `http://127.0.0.1:${port}/mcp`;
  return { token, mcpUrl };
}

async function connectMcp() {
  const { token, mcpUrl } = getMcpConfig();

  const client = new Client({
    name: "twiggy-genie-backend",
    version: "1.0.0"
  });

  const transport = new StreamableHTTPClientTransport(
    new URL(mcpUrl),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    }
  );

  await client.connect(transport);
  return client;
}

async function listMcpTools() {
  const client = await connectMcp();

  try {
    return await client.listTools();
  } finally {
    await client.close();
  }
}

async function callMcpTool(toolName, toolArguments = {}) {
  const client = await connectMcp();

  try {
    return await client.callTool({
      name: toolName,
      arguments: toolArguments
    });
  } finally {
    await client.close();
  }
}

module.exports = {
  listMcpTools,
  callMcpTool
};