const vs_code = acquireVsCodeApi();
const pending_requests = new Map();

window.addEventListener('message', event => {
	const message = event.data;
	if (message.req_id && pending_requests.has(message.req_id)) {
		const resolve = pending_requests.get(message.req_id);
		pending_requests.delete(message.req_id);
		resolve(message);
	}
});

window.vs_code = {
	...vs_code,
	postMessageAndGet: (command, args = {}) => {
		return new Promise(resolve => {
			const req_id = Math.random().toString(36).substring(2, 11);
			pending_requests.set(req_id, resolve);
			vs_code.postMessage({ command, req_id, ...args });
		});
	}
};

require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' } });

function addUserMessage(initial_text = '') {
	// Create user message
	const $messages_container = $`#messages`;
	const $user_msg = $messages_container.emmet`user-message.editing`;
	$user_msg.value = initial_text;

	// On prompt validation
	$user_msg.onValidate = async prompt_text => {
		// Send prompt and stream response into agent message
		const result = await vllm([{ role: 'user', content: prompt_text }], chunk => {
			// Agent message (create if fisrt chunck)
			let $agent_msg = $`agent-message:last-child` || $messages_container.emmet`agent-message`;
			$agent_msg.value += chunk;
		});

		if (result) addUserMessage('');
	};
}

require(['vs/editor/editor.main'], () => {
	addUserMessage('');
});
