async function vllm(messages, ondata) {
	const { host, api_key, model } = await window.vs_code.postMessageAndGet('get_vllm_settings');
	console.log({ host, api_key, model });

	if (!host) {
		await window.vs_code.postMessageAndGet('set_host');
		return vllm(messages, ondata);
	}

	if (!api_key) {
		await window.vs_code.postMessageAndGet('set_api_key');
		return vllm(messages, ondata);
	}

	if (!model) {
		await window.vs_code.postMessageAndGet('set_model');
		return vllm(messages, ondata);
	}

	const response = await fetch(`${host}/v1/chat/completions`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${api_key}`
		},
		body: JSON.stringify({
			model,
			messages,
			stream: true
		})
	});

	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let full_content = '';

	while (true) {
		const { done, value } = await reader.read();
		if (done) break;

		const chunk = decoder.decode(value, { stream: true });
		const lines = chunk.split('\n');

		for (const line of lines) {
			if (!line.startsWith('data: ')) continue;
			const data = line.slice(6);
			if (data === '[DONE]') break;

			try {
				const json = JSON.parse(data);
				const content = json.choices[0].delta.content || '';
				full_content += content;
				ondata(content);
			} catch (e) {
				console.error('Error parsing vLLM chunk:', e);
			}
		}
	}

	return full_content;
}
