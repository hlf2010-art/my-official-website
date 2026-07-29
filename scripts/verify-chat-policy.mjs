import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  CHAT_CONTEXT_MESSAGE_LIMIT,
  SYSTEM_PROMPT_EN,
  SYSTEM_PROMPT_ZH,
  enforceGroundedReply,
  isGroundedReply,
  parseChatBody,
  streamRelay,
} from '../edge-functions/api/chat.js';

const groundedZh = '现场研究覆盖四类角色。【来源：案例《智造 Copilot》· 研究发现】';
const groundedEn =
  'The project began with a broad technology brief. [Source: Case "Manufacturing Copilot" · Project background]';

assert.equal(isGroundedReply(groundedZh, 'zh'), true);
assert.equal(isGroundedReply(groundedEn, 'en'), true);
assert.equal(
  isGroundedReply('这是没有引用的事实回答。', 'zh'),
  false,
  'uncited factual text must not pass'
);
assert.equal(
  isGroundedReply('伪造来源。【来源：案例《不存在》· 项目成果】', 'zh'),
  false,
  'unknown sources must not pass'
);
assert.equal(
  enforceGroundedReply('这是没有引用的事实回答。', 'zh').includes('【资料状态：无支持材料】'),
  true,
  'invalid answers must become an explicit refusal'
);

const parsed = parseChatBody({
  lang: 'zh',
  messages: Array.from({ length: 20 }, (_, index) => ({
    role: index % 2 ? 'assistant' : 'user',
    content: `message-${index}`,
  })),
});
assert.equal(parsed.messages.length, CHAT_CONTEXT_MESSAGE_LIMIT);
assert.equal(parsed.messages[0].content, 'message-8');

assert.match(SYSTEM_PROMPT_ZH, /每个包含临风经历、项目、数字/);
assert.match(SYSTEM_PROMPT_ZH, /本站没有联系表单、工单、邮件代发、CRM/);
assert.match(SYSTEM_PROMPT_ZH, /最近 12 条对话发送给 DeepSeek API/);
assert.match(SYSTEM_PROMPT_EN, /Every paragraph or list item containing a factual claim/);
assert.match(SYSTEM_PROMPT_EN, /This site has no contact form, ticket, email relay, CRM/);

const invalidSse = [
  `data: ${JSON.stringify({ choices: [{ delta: { content: '没有引用的事实。' } }] })}`,
  'data: [DONE]',
  '',
].join('\n\n');
const upstream = new Response(invalidSse, {
  headers: { 'Content-Type': 'text/event-stream' },
});
let relayed = '';
await streamRelay(
  upstream,
  {
    write: (chunk) => {
      relayed += chunk;
    },
    end: () => {},
  },
  'zh'
);
assert.match(relayed, /资料状态：无支持材料/);
assert.doesNotMatch(relayed, /没有引用的事实/);

const widgetSource = await readFile(
  new URL('../src/components/ChatWidget.tsx', import.meta.url),
  'utf8'
);
const zhConfigSource = await readFile(new URL('../src/config.ts', import.meta.url), 'utf8');
assert.match(widgetSource, /CHAT_CONTEXT_MESSAGE_LIMIT = 12/);
assert.match(widgetSource, /chatConfig\.privacyDetails/);
assert.doesNotMatch(
  zhConfigSource,
  /答不上来的地方，我帮你喊他本人/,
  'the UI must not claim a nonexistent handoff'
);
assert.match(zhConfigSource, /不能承诺上游会在具体多少天后删除/);

console.log('chat evidence, refusal, privacy, and handoff policy checks passed');
