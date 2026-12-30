(function (window, document, $) {
    'use strict';

    function initSelect2(scope) {
        if (!$.fn.select2) return;

        var $scope = $(scope);
        $scope.filter('select').add($scope.find('select')).each(function () {
            var $select = $(this);
            var isQuillControl = $select.closest('.ql-toolbar').length ||
                Array.prototype.some.call(this.classList, function (className) {
                    return className.indexOf('ql-') === 0;
                });
            var isFlatpickrControl = $select.closest('.flatpickr-calendar').length > 0;

            if (isFlatpickrControl) {
                if ($select.hasClass('select2-hidden-accessible')) {
                    $select.select2('destroy');
                }
                return;
            }

            if ($select.hasClass('select2-hidden-accessible') ||
                $select.closest('.dataTables_length').length ||
                isQuillControl) return;

            var options = { width: '100%' };
            var placeholder = $select.find('option').filter(function () {
                return this.value === '';
            }).first().text().trim();

            if (placeholder) options.placeholder = placeholder;

            var $modal = $select.closest('.modal');
            if ($modal.length) options.dropdownParent = $modal;

            $select.select2(options);
        });
    }

    window.GCMS = window.GCMS || {};
    window.GCMS.initSelect2 = initSelect2;

    if (document.body) {
        initSelect2(document.body);

        var observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                mutation.addedNodes.forEach(function (node) {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        initSelect2(node);
                    }
                });
            });
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }
})(window, document, window.jQuery);
