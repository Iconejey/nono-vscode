class UserMessage extends CustomComponent {
	connectedCallback() {
		this.state = this.getAttribute('state') || 'editing';
		this.value = this.getAttribute('value') || '';

		this.renderHTML();
		this.updateStateView();
	}

	renderHTML() {
		this.innerHTML = html`
			<div class="user-message-container">
				<div class="editor-view">
					<div class="monaco-editor-target"></div>
				</div>
				<div class="rendered-view markdown-body"></div>
			</div>
		`;

		this.editor_view_el = this.querySelector('.editor-view');
		this.rendered_view_el = this.querySelector('.rendered-view');
		this.editor_target_el = this.querySelector('.monaco-editor-target');

		this.rendered_view_el.addEventListener('dblclick', () => {
			this.setMode('editing');
		});
	}

	setMode(new_state) {
		this.state = new_state;
		this.updateStateView();
	}

	updateStateView() {
		if (this.state === 'editing') {
			this.editor_view_el.style.display = 'block';
			this.rendered_view_el.style.display = 'none';

			if (!this.editor && window.monaco) this.initMonacoEditor();
			else if (this.editor) {
				this.editor.setValue(this.value);
				this.editor.focus();
				this.editor.layout();
			}
		} else {
			if (this.editor) this.value = this.editor.getValue();
			this.editor_view_el.style.display = 'none';
			this.rendered_view_el.style.display = 'block';

			const html_rendered = window.marked ? marked.parse(this.value) : this.value;
			this.rendered_view_el.innerHTML = html_rendered;
		}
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
					{ token: 'delimiter.bracket', foreground: '89ddff' },
					{ token: 'delimiter.square', foreground: '89ddff' },
					{ token: 'key', foreground: '89ddff' }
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

		this.editor = monaco.editor.create(this.editor_target_el, {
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
			this.editor_view_el.style.height = `${content_height}px`;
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
			this.setMode('rendered');

			if (typeof this.onValidate === 'function') this.onValidate(prompt_text);
		});

		setTimeout(() => {
			this.editor.focus();
			update_height();
		}, 50);
	}
}

register(UserMessage);
