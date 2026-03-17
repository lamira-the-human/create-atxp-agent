/**
 * {{PROJECT_NAME}} — ATXP-powered AI agent
 *
 * Prerequisites:
 *   1. npx atxp agent register  (get wallet + email + $5 credits)
 *   2. export ATXP_CONNECTION=<your-connection-string>
 *   3. npm install && npm start
 *
 * Docs: https://docs.atxp.ai
 */

const Anthropic = require('@anthropic-ai/sdk');

const CONNECTION = process.env.ATXP_CONNECTION;
if (!CONNECTION) {
  console.error('Error: ATXP_CONNECTION environment variable is not set.');
  console.error('Run: npx atxp agent register');
  process.exit(1);
}

// ATXP tool call helper — routes tool calls through your agent account
async function callAtxpTool(tool, params) {
  const url = new URL('https://api.atxp.ai/v1/tool');
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CONNECTION}`,
    },
    body: JSON.stringify({ tool, params }),
  });
  if (!res.ok) throw new Error(`ATXP tool error: ${res.status} ${await res.text()}`);
  return res.json();
}

// Define ATXP tools for Claude
const tools = [
  {
    name: 'web_search',
    description: 'Search the web and return real-time results',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
      },
      required: ['query'],
    },
  },
  {
    name: 'send_email',
    description: 'Send an email from your agent\'s ATXP email address',
    input_schema: {
      type: 'object',
      properties: {
        to: { type: 'string', description: 'Recipient email' },
        subject: { type: 'string', description: 'Email subject' },
        body: { type: 'string', description: 'Email body (plain text)' },
      },
      required: ['to', 'subject', 'body'],
    },
  },
  {
    name: 'pay',
    description: 'Send a payment to another ATXP account',
    input_schema: {
      type: 'object',
      properties: {
        to: { type: 'string', description: 'Recipient ATXP account ID' },
        amount: { type: 'number', description: 'Amount in USD to send' },
        memo: { type: 'string', description: 'Optional payment memo' },
      },
      required: ['to', 'amount'],
    },
  },
];

async function runAgent(task) {
  const client = new Anthropic();
  const messages = [{ role: 'user', content: task }];

  console.log(`\nAgent task: ${task}\n`);

  while (true) {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      tools,
      messages,
    });

    // Add assistant response
    messages.push({ role: 'assistant', content: response.content });

    if (response.stop_reason === 'end_turn') {
      const text = response.content.find(b => b.type === 'text');
      if (text) console.log('Agent:', text.text);
      break;
    }

    if (response.stop_reason === 'tool_use') {
      const toolResults = [];

      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;

        console.log(`  → Calling tool: ${block.name}`, block.input);

        let result;
        try {
          result = await callAtxpTool(block.name, block.input);
          console.log(`  ✓ ${block.name} succeeded`);
        } catch (err) {
          result = { error: err.message };
          console.log(`  ✗ ${block.name} failed: ${err.message}`);
        }

        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(result),
        });
      }

      messages.push({ role: 'user', content: toolResults });
    }
  }
}

// Example task — replace with your own
runAgent(
  'Search for the latest news about AI agent frameworks, then send me a brief summary email to test@example.com'
).catch(console.error);
