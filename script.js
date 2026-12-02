const vs_code = acquireVsCodeApi();

$('#send-btn').addEventListener('click', () => {
	const prompt = $('#prompt-input').value;
	if (prompt) vs_code.postMessage({ type: 'prompt', text: prompt });
});
