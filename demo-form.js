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

    function createDemoForm({ form, status }) {
        if (!form || !status) return null;

        let hasResult = false;

        function onSubmit(event) {
            event.preventDefault();
            if (!form.reportValidity()) return;

            hasResult = true;
            status.textContent = successMessage;
        }

        function onInput() {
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

    return { createDemoForm, enhanceDemoForms };
}));
