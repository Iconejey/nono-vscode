const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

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

		webview_view.webview.onDidReceiveMessage(async message => {
			if (message.type === 'prompt') vscode.window.showInformationMessage(`Prompt received: ${message.text}`);
			else if (message.type === 'render_markdown') {
				const html_content = await vscode.commands.executeCommand('markdown.api.render', message.text);
				webview_view.webview.postMessage({
					type: 'rendered_markdown',
					id: message.id,
					html: html_content
				});
			}
		});

		webview_view.webview.html = this.getHtmlForWebview(webview_view.webview);
	}

	getHtmlForWebview(webview) {
		const components_path = path.join(this.extension_path, '..', 'Nolib', 'frontend', 'components.js');
		const common_css_path = path.join(this.extension_path, '..', 'Nolib', 'frontend', 'common.css');
		const styles_css_path = path.join(this.extension_path, 'styles.css');
		const script_js_path = path.join(this.extension_path, 'script.js');
		const user_message_js_path = path.join(this.extension_path, 'components', 'user_message.js');
		const html_template_path = path.join(this.extension_path, 'index.html');

		const components_uri = webview.asWebviewUri(vscode.Uri.file(components_path));
		const common_css_uri = webview.asWebviewUri(vscode.Uri.file(common_css_path));
		const styles_css_uri = webview.asWebviewUri(vscode.Uri.file(styles_css_path));
		const script_js_uri = webview.asWebviewUri(vscode.Uri.file(script_js_path));
		const user_message_js_uri = webview.asWebviewUri(vscode.Uri.file(user_message_js_path));

		const editor_config = vscode.workspace.getConfiguration('editor');
		const font_size = editor_config.get('fontSize') || 15;
		const font_family = editor_config.get('fontFamily') || 'Consolas, monospace';

		let html_content = fs.readFileSync(html_template_path, 'utf8');
		html_content = html_content
			.replace('{{common_css_uri}}', common_css_uri)
			.replace('{{styles_css_uri}}', styles_css_uri)
			.replace('{{components_uri}}', components_uri)
			.replace('{{script_js_uri}}', script_js_uri)
			.replace('{{user_message_js_uri}}', user_message_js_uri)
			.replace('{{editor_font_size}}', font_size)
			.replace('{{editor_font_family}}', font_family);

		return html_content;
	}
}

function activate(context) {
	const provider = new NonoSidebarProvider(context.extensionUri, context.extensionPath);

	context.subscriptions.push(vscode.window.registerWebviewViewProvider('nono.sidebarView', provider));
}

function deactivate() {}

module.exports = {
	activate,
	deactivate
};
