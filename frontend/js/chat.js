(() => {
    "use strict";

    const API_BASE = window.PHISHGUARD_API_BASE;

    const launcher = document.getElementById("phishChatLauncher");
    const panel = document.getElementById("phishChatPanel");
    const closeButton = document.getElementById("phishChatClose");
    const minimizeButton = document.getElementById("phishChatMinimize");
    const form = document.getElementById("phishChatForm");
    const input = document.getElementById("phishChatInput");
    const sendButton = document.getElementById("phishChatSend");
    const messages = document.getElementById("phishChatMessages");
    const welcome = document.getElementById("phishChatWelcome");
    const typing = document.getElementById("phishChatTyping");
    const suggestions = document.querySelectorAll("[data-chat-prompt]");

    if (!launcher || !panel || !form || !input || !messages) {
        console.error("PhishGuard AI chat elements are missing.");
        return;
    }

    let history = [];
    let isSending = false;

    function openChat() {
        panel.hidden = false;
        document.getElementById("phishAiRobot").hidden = true;
        launcher.setAttribute("aria-expanded", "true");
        input.focus();
    }

    function closeChat() {
        panel.hidden = true;
        document.getElementById("phishAiRobot").hidden = false;
        launcher.setAttribute("aria-expanded", "false");
    }

    launcher.addEventListener("click", () => {
        if (panel.hidden) openChat();
        else closeChat();
    });

    closeButton.addEventListener("click", closeChat);
    minimizeButton.addEventListener("click", closeChat);

    function scrollToBottom() {
        messages.scrollTop = messages.scrollHeight;
    }

    function formatMessage(text) {
    const container = document.createElement("div");
    container.className = "phish-chat-formatted";

    let currentList = null;
    let currentListType = null;

    function addInlineFormatting(element, value) {
        const parts = value.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

        parts.forEach((part) => {
            if (!part) return;

            const boldMatch = part.match(/^\*\*(.+)\*\*$/);
            const codeMatch = part.match(/^`([^`]+)`$/);

            if (boldMatch) {
                const strong = document.createElement("strong");
                strong.textContent = boldMatch[1];
                element.appendChild(strong);
            } else if (codeMatch) {
                const code = document.createElement("code");
                code.className = "phish-chat-inline-code";
                code.textContent = codeMatch[1];
                element.appendChild(code);
            } else {
                element.appendChild(document.createTextNode(part));
            }
        });
    }

    function closeList() {
        currentList = null;
        currentListType = null;
    }

    text.split(/\r?\n/).forEach((rawLine) => {
        const line = rawLine.trim();

        if (!line) {
            closeList();
            return;
        }

        // Horizontal separators: ---, ***, ___ or \---
        if (/^\\?(-{3,}|\*{3,}|_{3,})$/.test(line)) {
            closeList();
            container.appendChild(document.createElement("hr"));
            return;
        }

        const heading = line.match(/^(#{1,6})\s+(.+)$/);

        if (heading) {
            closeList();

            const level = heading[1].length;
            const element = document.createElement(`h${Math.min(level + 2, 5)}`);

            addInlineFormatting(element, heading[2]);
            container.appendChild(element);
            return;
        }

        const bullet = line.match(/^[-*•]\s+(.+)$/);
        const numbered = line.match(/^\d+[.)]\s+(.+)$/);

        if (bullet || numbered) {
            const listType = numbered ? "ol" : "ul";

            if (!currentList || currentListType !== listType) {
                closeList();
                currentList = document.createElement(listType);
                currentListType = listType;
                container.appendChild(currentList);
            }

            const item = document.createElement("li");
            addInlineFormatting(item, (bullet || numbered)[1]);
            currentList.appendChild(item);
            return;
        }

        closeList();

        const paragraph = document.createElement("p");
        addInlineFormatting(paragraph, line);
        container.appendChild(paragraph);
    });

    return container;
}

    function addMessage(role, text) {
        const bubble = document.createElement("div");
        bubble.className = `phish-chat-message ${role}`;
        bubble.appendChild(formatMessage(text));

        messages.appendChild(bubble);
        scrollToBottom();

        return bubble;
    }

    function setTyping(active) {
        typing.hidden = !active;
        scrollToBottom();
    }

    function updateSendButton() {
        sendButton.disabled = isSending || !input.value.trim();
    }

    async function sendMessage(message) {
        message = message.trim();

        if (!message || isSending) return;

        welcome.hidden = true;

        addMessage("user", message);

        const previousHistory = history.slice();

        history.push({
            role: "user",
            content: message
        });

        if (history.length > 10) {
            history = history.slice(-10);
        }

        input.value = "";
        input.style.height = "auto";

        isSending = true;
        updateSendButton();
        setTyping(true);

        let assistantBubble = null;
        let assistantText = "";

        try {
            const response = await fetch(`${API_BASE}/api/chat/stream`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "text/event-stream"
                },
                body: JSON.stringify({
                    message,
                    history: previousHistory.slice(-10)
                })
            });

            if (!response.ok) {
                let errorMessage = "Unable to contact the AI assistant.";

                try {
                    const data = await response.json();
                    errorMessage = data.error || errorMessage;
                } catch (_) {}

                throw new Error(errorMessage);
            }

            if (!response.body) {
                throw new Error("Streaming is not supported by this browser.");
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            let buffer = "";
            let streamCompleted = false;

            while (true) {
                const { value, done } = await reader.read();

                if (done) break;

                buffer += decoder.decode(value, { stream: true });

                const events = buffer.split("\n\n");
                buffer = events.pop() || "";

                for (const rawEvent of events) {
                    const dataLine = rawEvent
                        .split("\n")
                        .find(line => line.startsWith("data:"));

                    if (!dataLine) continue;

                    const payload = JSON.parse(
                        dataLine.slice(5).trim()
                    );

                    if (payload.type === "delta") {
                        assistantText += payload.text;

                        if (!assistantBubble) {
                            setTyping(false);
                            assistantBubble = document.createElement("div");
                            assistantBubble.className = "phish-chat-message assistant";

                            const content = document.createElement("div");
                            content.className = "phish-chat-stream-content";
                            assistantBubble.appendChild(content);

                            messages.appendChild(assistantBubble);
                        }

                        const content = assistantBubble.firstElementChild;
                        content.textContent = assistantText;

                        scrollToBottom();
                    }

                    if (payload.type === "done") {
                        streamCompleted = true;
                    }

                    if (payload.type === "error") {
                        throw new Error(payload.message || "Streaming failed.");
                    }
                }
            }

            if (!streamCompleted) {
                throw new Error("The AI response ended unexpectedly. Please try again.");
            }

            if (!assistantText.trim()) {
                throw new Error("The AI assistant returned an empty response.");
            }

            // Apply safe formatting after all streamed text has arrived.
            assistantBubble.replaceChildren(formatMessage(assistantText));

            history.push({
                role: "assistant",
                content: assistantText
            });

            if (history.length > 10) {
                history = history.slice(-10);
            }

        } catch (error) {
            history = previousHistory;

            if (assistantBubble) {
                assistantBubble.remove();
            }

            addMessage(
                "assistant",
                `Sorry, I couldn't process your request. ${error.message} Please try again.`
            );

        } finally {
            isSending = false;
            setTyping(false);
            updateSendButton();
            input.focus();
        }
    }

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        sendMessage(input.value);
    });

    input.addEventListener("input", () => {
        input.style.height = "auto";
        input.style.height = `${Math.min(input.scrollHeight, 95)}px`;
        updateSendButton();
    });

    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            form.requestSubmit();
        }
    });

    suggestions.forEach((button) => {
        button.addEventListener("click", () => {
            openChat();
            sendMessage(button.dataset.chatPrompt || "");
        });
    });

    updateSendButton();

    console.log("PhishGuard AI streaming chat initialized successfully.");
})();



