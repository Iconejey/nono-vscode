const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

async function updateVllmSetting(configKey, prompt, isPassword = false) {
	const result = await vscode.window.showInputBox({ prompt, password: isPassword });
	if (result) {
		const config = vscode.workspace.getConfiguration('nono');
		await config.update(configKey, result, vscode.ConfigurationTarget.Global);
		vscode.window.showInformationMessage(`Updated ${configKey} successfully`);
	}
}

class NonoSidebarProvider {
	constructor(extension_uri, extension_path) {
		this.extension_uri = extension_uri;
		this.extension_path = extension_path;
	}

	resolveWebviewView(webview_view, context, token) {
		this.webview_view = webview_view;

		const nolib_frontend_path = path.join(this.extension_path, '..', 'Nolib', 'frontend');
		const components_dir_path = path.join(this.extension_path, 'components');

		webview_view.webview.options = {
			enableScripts: true,
			localResourceRoots: [this.extension_uri, vscode.Uri.file(nolib_frontend_path), vscode.Uri.file(components_dir_path)]
		};

		const cases = {
			get_vllm_settings: async message => {
				const config = vscode.workspace.getConfiguration('nono');
				let host = config.get('vllm_host');
				let api_key = config.get('vllm_api_key');
				let model = config.get('vllm_model');

				if (!host) {
					const result = await vscode.window.showInputBox({ prompt: 'Enter vLLm Host (e.g. http://localhost:8000)' });
					if (result) {
						await config.update('vllm_host', result, vscode.ConfigurationTarget.Global);
						host = result;
					}
				}

				if (!api_key) {
					const result = await vscode.window.showInputBox({ prompt: 'Enter vLLM API Key', password: true });
					if (result) {
						await config.update('vllm_api_key', result, vscode.ConfigurationTarget.Global);
						api_key = result;
					}
				}

				if (!model) {
					const result = await vscode.window.showInputBox({ prompt: 'Enter vLLM Model Name' });
					if (result) {
						await config.update('vllm_model', result, vscode.ConfigurationTarget.Global);
						model = result;
					}
				}

				message.res({ api_key, model, host });
			},

			prompt: async message => {
				vscode.window.showInformationMessage(`Prompt received: ${message.text}`);
			},

			show_notification: async message => {
				console.log('Notification received:', message);
				const { text, type } = message;
				if (type === 'error') vscode.window.showErrorMessage(text);
				if (type === 'info') vscode.window.showInformationMessage(text);
				if (type === 'warning') vscode.window.showWarningMessage(text);
				message.res({ type: 'notification_shown' });
			},

			render_markdown: async message => {
				const html_content = await vscode.commands.executeCommand('markdown.api.render', message.text);
				message.res({
					type: 'rendered_markdown',
					id: message.id,
					html: html_content
				});
			}
		};

		webview_view.webview.onDidReceiveMessage(message => {
			message.res = data => {
				webview_view.webview.postMessage({
					type: message.command,
					req_id: message.req_id,
					...data
				});
			};
			cases[message.command]?.(message);
		});
		webview_view.webview.html = this.getHtmlForWebview(webview_view.webview);
	}

	getHtmlForWebview(webview) {
		const components_path = path.join(this.extension_path, '..', 'Nolib', 'frontend', 'components.js');
		const common_css_path = path.join(this.extension_path, '..', 'Nolib', 'frontend', 'common.css');
		const styles_css_path = path.join(this.extension_path, 'css', 'styles.css');
		const agent_message_css_path = path.join(this.extension_path, 'css', 'agent_message.css');
		const user_message_css_path = path.join(this.extension_path, 'css', 'user_message.css');
		const main_js_path = path.join(this.extension_path, 'js', 'main.js');
		const vllm_js_path = path.join(this.extension_path, 'js', 'vllm.js');
		const agent_message_js_path = path.join(this.extension_path, 'components', 'agent_message.js');
		const user_message_js_path = path.join(this.extension_path, 'components', 'user_message.js');
		const html_template_path = path.join(this.extension_path, 'index.html');

		const components_uri = webview.asWebviewUri(vscode.Uri.file(components_path));
		const common_css_uri = webview.asWebviewUri(vscode.Uri.file(common_css_path));
		const styles_css_uri = webview.asWebviewUri(vscode.Uri.file(styles_css_path));
		const agent_message_css_uri = webview.asWebviewUri(vscode.Uri.file(agent_message_css_path));
		const user_message_css_uri = webview.asWebviewUri(vscode.Uri.file(user_message_css_path));
		const main_js_uri = webview.asWebviewUri(vscode.Uri.file(main_js_path));
		const vllm_js_uri = webview.asWebviewUri(vscode.Uri.file(vllm_js_path));
		const agent_message_js_uri = webview.asWebviewUri(vscode.Uri.file(agent_message_js_path));
		const user_message_js_uri = webview.asWebviewUri(vscode.Uri.file(user_message_js_path));
		const html_template_path_uri = webview.asWebviewUri(vscode.Uri.file(html_template_path));

		const editor_config = vscode.workspace.getConfiguration('editor');
		const font_size = editor_config.get('fontSize') || 15;
		const font_family = editor_config.get('fontFamily') || 'Consolas, monospace';

		let html_content = fs.readFileSync(html_template_path, 'utf8');
		html_content = html_content
			.replace('{{common_css_uri}}', common_css_uri)
			.replace('{{styles_css_uri}}', styles_css_uri)
			.replace('{{agent_message_css_uri}}', agent_message_css_uri)
			.replace('{{user_message_css_uri}}', user_message_css_uri)
			.replace('{{components_uri}}', components_uri)
			.replace('{{agent_message_js_uri}}', agent_message_js_uri)
			.replace('{{vllm_js_uri}}', vllm_js_uri)
			.replace('{{main_js_uri}}', main_js_uri)
			.replace('{{user_message_js_uri}}', user_message_js_uri)
			.replace('{{editor_font_size}}', font_size)
			.replace('{{editor_font_family}}', font_family);

		return html_content;
	}
}

function activate(context) {
	const provider = new NonoSidebarProvider(context.extensionUri, context.extensionPath);
	context.subscriptions.push(vscode.window.registerWebviewViewProvider('nono.sidebarView', provider));

	context.subscriptions.push(
		vscode.commands.registerCommand('nono.setVllmHost', () => updateVllmSetting('vllm_host', 'Enter vLLm Host (e.g. http://localhost:8000)')),
		vscode.commands.registerCommand('nono.setVllmApiKey', () => updateVllmSetting('vllm_api_key', 'Enter vLLM API Key', true)),
		vscode.commands.registerCommand('nono.setVllmModel', () => updateVllmSetting('vllm_model', 'Enter vLLM Model Name'))
	);
}

function deactivate() {}

module.exports = {
	activate,
	deactivate
};
