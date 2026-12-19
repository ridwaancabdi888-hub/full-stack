(function (root, factory) {
    const api = factory();

    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }

    root.FullStackDemoForm = api;

    if (root.document) {
        api.enhanceDemoForms(root.document);
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    const successMessage = 'Validation passed. This practice form does not send or store your information.';
    const blankMessage = 'Please enter more than spaces.';

    function requiredTextFields(form) {
        return [...(form.elements || [])].filter((field) => field
            && field.required
            && typeof field.setCustomValidity === 'function'
            && (field.type === 'text' || field.type === 'search' || field.tagName === 'TEXTAREA'));
    }

    function markBlankFields(form) {
        for (const field of requiredTextFields(form)) {
            const value = String(field.value ?? '');
            field.setCustomValidity(value !== '' && value.trim() === '' ? blankMessage : '');
        }
    }

    function createDemoForm({ form, status }) {
        if (!form || !status) return null;

        let hasResult = false;

        function onSubmit(event) {
            event.preventDefault();
            markBlankFields(form);
            if (!form.reportValidity()) return;

            hasResult = true;
            status.textContent = successMessage;
        }

        function onInput(event) {
            const field = event && event.target;
            if (field && typeof field.setCustomValidity === 'function') {
                field.setCustomValidity('');
            }

            if (!hasResult) return;

            hasResult = false;
            status.textContent = '';
        }

        form.addEventListener('submit', onSubmit);
        form.addEventListener('input', onInput);

        return {
            destroy() {
                form.removeEventListener('submit', onSubmit);
                form.removeEventListener('input', onInput);
            },
        };
    }

    function enhanceDemoForms(documentRef) {
        if (!documentRef) return [];

        return [...documentRef.querySelectorAll('[data-demo-form]')]
            .map((form) => createDemoForm({
                form,
                status: form.querySelector('[data-demo-form-status]'),
            }))
            .filter(Boolean);
    }

    return { blankMessage, createDemoForm, enhanceDemoForms };
}));
