const vscode = require('vscode');
const path = require('path');

class NonoSidebarProvider {
	constructor(extension_uri, extension_path) {
		this.extension_uri = extension_uri;
		this.extension_path = extension_path;
	}

	resolveWebviewView(webview_view, context, token) {
		this.webview_view = webview_view;

		const nolib_frontend_path = path.join(this.extension_path, '..', 'Nolib', 'frontend');

		webview_view.webview.options = {
			enableScripts: true,
			localResourceRoots: [this.extension_uri, vscode.Uri.file(nolib_frontend_path)]
		};

		webview_view.webview.html = this.getHtmlForWebview(webview_view.webview);
	}

	getHtmlForWebview(webview) {
		const components_path = path.join(this.extension_path, '..', 'Nolib', 'frontend', 'components.js');
		const common_css_path = path.join(this.extension_path, '..', 'Nolib', 'frontend', 'common.css');

		const components_uri = webview.asWebviewUri(vscode.Uri.file(components_path));
		const common_css_uri = webview.asWebviewUri(vscode.Uri.file(common_css_path));

		return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>Nono Panel</title>
	<link rel="stylesheet" href="${common_css_uri}">
	<style>
		body {
			padding: 12px;
			color: var(--vscode-foreground);
			font-family: var(--vscode-font-family);
			background-color: var(--vscode-sideBar-background);
		}

		.nono-panel {
			display: flex;
			flex-direction: column;
			gap: 12px;

			& .header {
				display: flex;
				align-items: center;
				gap: 8px;
				font-weight: bold;
				font-size: 14px;
				color: var(--vscode-sideBarTitle-foreground);
			}

			& .status {
				padding: 8px 12px;
				border-radius: 4px;
				background-color: var(--vscode-editor-background);
				border: 1px solid var(--vscode-widget-border);
				font-size: 12px;
			}

			& .input-container {
				display: flex;
				gap: 6px;

				& input {
					flex: 1;
					padding: 6px 10px;
					border-radius: 4px;
					border: 1px solid var(--vscode-input-border);
					background-color: var(--vscode-input-background);
					color: var(--vscode-input-foreground);
					outline: none;

					&:focus {
						border-color: var(--vscode-focusBorder);
					}
				}

				& button {
					padding: 6px 12px;
					border-radius: 4px;
					border: none;
					background-color: var(--vscode-button-background);
					color: var(--vscode-button-foreground);
					cursor: pointer;

					&:hover {
						background-color: var(--vscode-button-hoverBackground);
					}
				}
			}
		}
	</style>
	<script src="${components_uri}"></script>
</head>
<body>
	<div class="nono-panel">
		<div class="header">
			<span>Nono Assistant</span>
		</div>
		<div class="status">
			Ready to replace Copilot agent. components.js loaded from adjacent repo.
		</div>
		<div class="input-container">
			<input type="text" id="prompt-input" placeholder="Ask Nono something..." />
			<button id="send-btn">Send</button>
		</div>
		<div id="messages"></div>
	</div>

	<script>
		const vscode = acquireVsCodeApi();

		$('#send-btn')?.addEventListener('click', () => {
			const prompt = $('#prompt-input')?.value;
			if (prompt) vscode.postMessage({ type: 'prompt', text: prompt });
		});
	</script>
</body>
</html>`;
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
