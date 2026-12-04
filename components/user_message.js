class UserMessage extends CustomComponent {
	static selectors = {
		$editor_view: '.editor-view',
		$rendered_view: '.rendered-view',
		$editor_target: '.monaco-editor-target'
	};

	constructor() {
		super();
		this.editor = null;
		this.onValidate = null;
	}

	connectedCallback() {
		this.innerHTML = html`
			<div class="user-message-container">
				<div class="editor-view">
					<div class="monaco-editor-target"></div>
				</div>
				<div class="rendered-view markdown-body"></div>
			</div>
		`;

		this.$rendered_view.ondblclick = () => {
			this.state = 'editing';
		};

		this.setState('value', 'attr()');
		if (this.value === null) this.value = '';

		this.setState('state', 'attr()', state => {
			if (state === 'editing') {
				this.$editor_view.style.display = 'block';
				this.$rendered_view.style.display = 'none';

				if (!this.editor && window.monaco) this.initMonacoEditor();
				else if (this.editor) {
					this.editor.setValue(this.value);
					this.editor.focus();
					this.editor.layout();
				}
			} else if (state === 'rendered') {
				if (this.editor) this.value = this.editor.getValue();
				this.$editor_view.style.display = 'none';
				this.$rendered_view.style.display = 'block';

				if (window.vs_code) {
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
				} else {
					const html_rendered = window.marked ? marked.parse(this.value) : this.value;
					this.$rendered_view.innerHTML = html_rendered;
				}
			}
		});
		if (this.state === null) this.state = 'editing';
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

		const update_height = () => {
			const content_height = Math.min(800, Math.max(80, this.editor.getContentHeight()));
			this.$editor_view.style.height = `${content_height}px`;
			this.editor.layout();
		};

		this.editor.onDidContentSizeChange(update_height);
		update_height();

		this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, async () => {
			if (window.prettier && window.prettierPlugins?.markdown) {
				const text = this.editor.getValue();
				const formatted = await prettier.format(text, { parser: 'markdown', plugins: [prettierPlugins.markdown] });
				this.editor.setValue(formatted);
				this.value = formatted;
			} else this.editor.getAction('editor.action.formatDocument')?.run();
		});

		this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyW, () => {
			const prompt_text = this.editor.getValue();
			this.value = prompt_text;
			if (prompt_text && window.vs_code) window.vs_code.postMessage({ type: 'prompt', text: prompt_text });
			this.state = 'rendered';

			if (typeof this.onValidate === 'function') this.onValidate(prompt_text);
		});

		setTimeout(() => {
			this.editor.focus();
			update_height();
		}, 50);
	}
}

register(UserMessage);
