const vs_code = acquireVsCodeApi();
window.vs_code = vs_code;

require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' } });

function createPromptMessage(initial_text = '') {
	const messages_container = document.getElementById('messages');
	const user_msg = document.createElement('user-message');
	user_msg.setAttribute('state', 'editing');
	user_msg.setAttribute('value', initial_text);

	user_msg.onValidate = () => {
		createPromptMessage('');
	};

	messages_container.appendChild(user_msg);
	messages_container.scrollTop = messages_container.scrollHeight;
}

require(['vs/editor/editor.main'], () => {
	createPromptMessage('');
});
