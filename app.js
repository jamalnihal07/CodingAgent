// ── State ──────────────────────────────────────────────
const conversationHistory = [];

// ── DOM References ─────────────────────────────────────
const chatArea   = document.getElementById('chat-area');
const userInput  = document.getElementById('user-input');
const sendBtn    = document.getElementById('send-btn');
const quickPromptsEl = document.getElementById('quick-prompts');

// ── Auto-resize textarea ────────────────────────────────
userInput.addEventListener('input', () => {
  userInput.style.height = 'auto';
  userInput.style.height = Math.min(userInput.scrollHeight, 180) + 'px';
});

// ── Enter to send (Shift+Enter = new line) ──────────────
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// ── Quick prompt buttons ────────────────────────────────
function quickSend(text) {
  userInput.value = text;
  quickPromptsEl.style.display = 'none';
  sendMessage();
}

// ── Append a chat bubble ────────────────────────────────
function appendMessage(role, content) {
  const msg = document.createElement('div');
  msg.className = 'message' + (role === 'user' ? ' user' : '');

  const avatar = document.createElement('div');
  avatar.className = 'avatar ' + (role === 'user' ? 'user' : 'agent');
  avatar.textContent = role === 'user' ? 'You' : 'CA';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = formatMessage(content);

  msg.appendChild(avatar);
  msg.appendChild(bubble);
  chatArea.appendChild(msg);
  chatArea.scrollTop = chatArea.scrollHeight;
  return bubble;
}

// ── Format markdown-lite (bold, inline code, code blocks) ──
function formatMessage(text) {
  // Escape HTML first
  text = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Fenced code blocks
  text = text.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) =>
    `<pre><code class="lang-${lang}">${code.trim()}</code></pre>`
  );

  // Inline code
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Bold
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  return text;
}

// ── Typing indicator ────────────────────────────────────
function showTyping() {
  const msg = document.createElement('div');
  msg.className = 'message';
  msg.id = 'typing-indicator';

  const avatar = document.createElement('div');
  avatar.className = 'avatar agent';
  avatar.textContent = 'CA';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';

  msg.appendChild(avatar);
  msg.appendChild(bubble);
  chatArea.appendChild(msg);
  chatArea.scrollTop = chatArea.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

// ── Main send handler ───────────────────────────────────
async function sendMessage() {
  const text = userInput.value.trim();
  if (!text) return;

  // Hide quick prompts after first message
  quickPromptsEl.style.display = 'none';

  // Show user bubble
  appendMessage('user', text);
  conversationHistory.push({ role: 'user', content: text });

  // Reset input
  userInput.value = '';
  userInput.style.height = 'auto';
  sendBtn.disabled = true;
  showTyping();

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        system: `You are an expert Coding Agent — a highly skilled software engineer and programming mentor.
You help users write, debug, explain, and improve code across all languages.
Format code in markdown code blocks with the language tag (e.g. \`\`\`python).
Be concise, practical, and friendly. When explaining concepts, use examples.
Focus on clean, production-quality code. If you spot potential bugs or improvements, mention them.`,
        messages: conversationHistory,
      }),
    });

    const data = await response.json();
    const reply =
      data?.content?.[0]?.text ||
      'Sorry, I could not get a response. Please try again.';

    removeTyping();
    appendMessage('assistant', reply);
    conversationHistory.push({ role: 'assistant', content: reply });

  } catch (err) {
    removeTyping();
    appendMessage('assistant', '⚠️ Connection error. Please check your internet and try again.');
    console.error('API error:', err);
  } finally {
    sendBtn.disabled = false;
    userInput.focus();
  }
}
