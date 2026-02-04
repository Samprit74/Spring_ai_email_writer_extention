console.log("Email Writer Extension Loaded");

const toneLabels = {
    professional: 'Professional',
    default: 'Default',
    casual: 'Casual',
    friendly: 'Friendly',
    genz: 'Gen-Z'
};

let selectedTone = 'professional';

function getEmailContent() {
    const selectors = [
        '.h7',
        '.a3s.ail',
        '.gmail_quote',
        '[role="presentation"]'
    ];

    for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (el) return el.innerText.trim();
    }
    return '';
}

function createAiButtonGroup() {
    const wrapper = document.createElement('div');
    wrapper.style.display = 'inline-flex';

    const mainButton = document.createElement('button');
    mainButton.className = 'T-I J-J5-Ji aoO v7 T-I-atl L3 T-I-JW ai-email-writer-button';
    mainButton.textContent = 'AI Reply';

    const toneButton = document.createElement('button');
    toneButton.className = 'T-I J-J5-Ji aoO v7 T-I-atl L3 T-I-JW ai-tone-dropdown';
    toneButton.textContent = `${toneLabels[selectedTone]} ▼`;

    const menu = document.createElement('div');
    menu.className = 'ai-tone-menu';
    menu.hidden = true;

    Object.entries(toneLabels).forEach(([value, label]) => {
        const item = document.createElement('div');
        item.className = 'ai-tone-item';
        item.textContent = label;

        if (value === selectedTone) {
            item.classList.add('selected');
        }

        item.onclick = () => {
            selectedTone = value;
            toneButton.textContent = `▼`;

            menu.querySelectorAll('.ai-tone-item').forEach(i =>
                i.classList.remove('selected')
            );
            item.classList.add('selected');

            menu.hidden = true;
        };

        menu.appendChild(item);
    });

    toneButton.onclick = (e) => {
        e.stopPropagation();
        menu.hidden = !menu.hidden;
    };

    wrapper.addEventListener('click', e => e.stopPropagation());

    document.addEventListener('click', () => {
        menu.hidden = true;
    });

    wrapper.appendChild(mainButton);
    wrapper.appendChild(toneButton);
    wrapper.appendChild(menu);

    return { wrapper, mainButton };
}

function findComposeToolbar() {
    const selectors = [
        '.btC',
        '.aDh',
        '[role="dialog"]',
        '.gU.Up'
    ];

    for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (el) return el;
    }
    return null;
}

function injectButton() {
    const toolbar = findComposeToolbar();
    if (!toolbar) return;

    if (toolbar.querySelector('.ai-email-writer-button')) return;

    const { wrapper, mainButton } = createAiButtonGroup();

    mainButton.addEventListener('click', async () => {
        try {
            mainButton.textContent = 'Generating…';
            mainButton.disabled = true;

            const response = await fetch('http://localhost:8080/api/email/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    emailContent: getEmailContent(),
                    tone: selectedTone
                })
            });

            if (!response.ok) throw new Error('API failed');

            const reply = await response.text();
            const composeBox = document.querySelector(
                'div[role="textbox"][g_editable="true"]'
            );

            if (composeBox) {
                composeBox.focus();
                document.execCommand('insertText', false, reply);
            }
        } catch (err) {
            console.error(err);
            alert('Error generating AI reply');
        } finally {
            mainButton.textContent = 'AI Reply';
            mainButton.disabled = false;
        }
    });

    toolbar.insertBefore(wrapper, toolbar.firstChild);
}

const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
        if ([...m.addedNodes].some(node =>
            node.nodeType === 1 &&
            (node.matches('.aDh, .btC,[role="dialog"]') ||
             node.querySelector?.('.aDh, .btC,[role="dialog"]'))
        )) {
            setTimeout(injectButton, 500);
        }
    }
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});
