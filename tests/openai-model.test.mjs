import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const fn = html.slice(html.indexOf('async function callAI('), html.indexOf('// ─── Prompt builder'));
for (const provider of ['openai', 'venice', 'anthropic']) {
  test('uses compatible parameters for ' + provider, async () => {
    let request;
    const callAI = runInNewContext(fn + '\ncallAI', { fetch: async (url, options) => {
      request = { url, body: JSON.parse(options.body) };
      return { json: async () => ({ choices: [{ message: { content: 'ok' } }], content: [{ text: 'ok' }] }) };
    } });
    assert.equal(await callAI([{ role: 'user', content: 'test' }], 'system', { provider, apiKey: 'test' }), 'ok');
    if (provider === 'openai') {
      assert.equal(request.body.model, 'gpt-6-luna');
      assert.equal(request.body.reasoning_effort, 'none');
      assert.equal(request.body.max_completion_tokens, 1000);
      assert.equal(request.body.max_tokens, undefined);
    } else {
      assert.equal(request.body.max_tokens, 1000);
      assert.equal(request.body.reasoning_effort, undefined);
    }
  });
}
