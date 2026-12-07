class AgentMessage extends CustomComponent {
	static selectors = {
		$content: '.message-content'
	};

	connectedCallback() {
		this.innerHTML = html`
			<div class="agent-message-container">
				<div class="message-content"></div>
			</div>
		`;

		this.setState('value', '', value => {
			this.$content.innerText = value;
		});
	}
}

register(AgentMessage);
