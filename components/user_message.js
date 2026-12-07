class UserMessage extends CustomComponent {
	static selectors = {
		$editor_view: '.editor-view',
		$rendered_view: '.rendered-view',
		$editor_target: '.monaco-editor-target'
	};

	connectedCallback() {
		this.innerHTML = html`
			<div class="user-message-container">
				<div class="editor-view">
					<div class="monaco-editor-target"></div>
				</div>
				<div class="rendered-view markdown-body"></div>
			</div>
		`;

		this.value = '';

		this.setClass('editing', false, editing => {
			// Editing
			if (editing) {
				if (!this.editor && window.monaco) this.initMonacoEditor();
				else if (this.editor) {
					this.editor.setValue(this.value);
					this.editor.focus();
					this.editor.layout();
				}
			}

			// Rendered
			else {
				this.value = this.editor?.getValue() || '';

				const request_id = Math.random().toString(36).substring(2);
				const on_message = event => {
					const msg = event.data;
					if (msg?.type === 'rendered_markdown' && msg?.id === request_id) {
						window.removeEventListener('message', on_message);
						this.$rendered_view.innerHTML = msg.html;
					}
				};

				window.addEventListener('message', on_message);
				window.vs_code.postMessage({ type: 'render_markdown', id: request_id, text: this.value });
			}
		});

		// this.$rendered_view.ondblclick = () => {
		// 	this.editing = true;
		// };
	}

	initMonacoEditor() {
		const computed_style = getComputedStyle(document.body);
		const bg_color = computed_style.getPropertyValue('--vscode-editor-background').trim();
		const fg_color = computed_style.getPropertyValue('--vscode-editor-foreground').trim();
		const cursor_color = computed_style.getPropertyValue('--vscode-editorCursor-foreground').trim();
		const selection_bg = computed_style.getPropertyValue('--vscode-editor-selectionBackground').trim();
		const line_highlight = computed_style.getPropertyValue('--vscode-editor-lineHighlightBackground').trim();

		if (!monaco.editor._vscode_theme_defined) {
			monaco.editor.defineTheme('vscode-custom-theme', {
				base: 'vs-dark',
				inherit: true,
				rules: [
					{ token: 'comment', foreground: '6A9955' },
					{ token: 'keyword', foreground: '569CD6' },
					{ token: 'string', foreground: 'CE9178' }
				],
				colors: {
					'editor.background': bg_color,
					'editor.foreground': fg_color,
					'editorCursor.foreground': cursor_color,
					'editor.selectionBackground': selection_bg,
					'editor.lineHighlightBackground': line_highlight
				}
			});
			monaco.editor._vscode_theme_defined = true;
		}

		const font_size = window.editor_font_size || 15;
		const font_family = window.editor_font_family || 'Consolas, monospace';

		this.editor = monaco.editor.create(this.$editor_target, {
			value: this.value,
			language: 'markdown',
			theme: 'vscode-custom-theme',
			automaticLayout: true,
			minimap: { enabled: false },
			wordWrap: 'on',
			fontSize: font_size,
			fontFamily: font_family,
			lineNumbers: 'off',
			glyphMargin: false,
			folding: false,
			lineDecorationsWidth: 0,
			lineNumbersMinChars: 0,
			scrollBeyondLastLine: false,
			overviewRulerLanes: 0,
			overviewRulerBorder: false,
			scrollbar: {
				verticalScrollbarSize: 6,
				horizontalScrollbarSize: 6
			},
			padding: { top: 8, bottom: 8 }
		});

		const updateHeight = () => {
			const content_height = Math.min(800, Math.max(32, this.editor.getContentHeight()));
			this.$editor_view.style.height = `${content_height}px`;
			this.editor.layout();
		};

		this.editor.onDidContentSizeChange(updateHeight);
		updateHeight();

		// Format on Ctrl+S
		this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, async () => {
			if (window.prettier && window.prettierPlugins?.markdown) {
				const text = this.editor.getValue();
				const formatted = await prettier.format(text, { parser: 'markdown', plugins: [prettierPlugins.markdown] });
				this.editor.setValue(formatted);
				this.value = formatted;
			} else this.editor.getAction('editor.action.formatDocument')?.run();
		});

		// Validate on Ctrl+W
		this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyW, () => {
			const prompt_text = this.editor.getValue().trim();
			if (!prompt_text) return;

			this.value = prompt_text;
			this.state = 'rendered';
			window.vs_code.postMessage({ type: 'user_message', text: prompt_text });

			this.onValidate?.(prompt_text);
		});

		setTimeout(() => {
			this.editor.focus();
			updateHeight();
		}, 50);
	}
}

register(UserMessage);
