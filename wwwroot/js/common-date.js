
/*!
 * GCMS Common Date Handling
 *
 * Features:
 * - Har input[type=date] ko DD/MM/YYYY me dikhata hai.
 * - Flatpickr altInput use karta hai.
 * - Actual value yyyy-MM-dd rehti hai.
 * - Server model binding compatible.
 * - Existing JavaScript compatible.
 * - Dynamic inputs (modal / grid rows) auto handle.
 * - Disabled / Readonly sync.
 *
 * Opt-out:
 * input par data-no-flatpickr lagao.
 */

(function (window, document) {

    'use strict';


    // ==================================================
    // 1. WAIT FOR FLATPICKR
    // ==================================================

    function waitForFlatpickr(tries) {

        if (typeof window.flatpickr !== 'undefined') {

            console.log('GCMS Date: Flatpickr loaded.');

            window.__gcmsDateBoot();

            return;
        }

        if (tries <= 0) {

            console.warn(
                'common-date.js: Flatpickr load nahi hua. CDN/path check karo.'
            );

            return;
        }

        setTimeout(function () {

            waitForFlatpickr(tries - 1);

        }, 100);

    }


    // ==================================================
    // 2. MAIN DATE INITIALIZATION
    // ==================================================

    window.__gcmsDateBoot = function () {


        // Prevent duplicate initialization

        if (window.__gcmsDateInitialized) {
            return;
        }


        if (typeof window.flatpickr === 'undefined') {

            console.warn('Flatpickr is not available.');

            return;
        }


        window.__gcmsDateInitialized = true;


        (function (window, document, $) {


            // ==================================================
            // 3. DATE FORMATS
            // ==================================================

            var DISPLAY_FORMAT = 'd/m/Y';

            var VALUE_FORMAT = 'Y-m-d';


            // ==================================================
            // 4. HELPER FUNCTIONS
            // ==================================================

            function pad(n) {

                return n < 10 ? '0' + n : '' + n;

            }


            // Convert:
            // 2026-01-23       -> 23/01/2026
            // 2026-01-23T00:00:00 -> 23/01/2026
            // Date object      -> 23/01/2026

            function formatDate(value) {

                if (!value) {
                    return '';
                }


                if (value instanceof Date) {

                    return pad(value.getDate()) + '/' +
                        pad(value.getMonth() + 1) + '/' +
                        value.getFullYear();

                }


                var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(
                    String(value)
                );


                return m
                    ? m[3] + '/' + m[2] + '/' + m[1]
                    : String(value);

            }


            // Convert:
            // 23/01/2026 -> 2026-01-23

            function toInputDate(value) {

                var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(
                    String(value || '')
                );


                return m
                    ? m[3] + '-' + m[2] + '-' + m[1]
                    : '';

            }


            // ==================================================
            // 5. GLOBAL GCMS DATE HELPERS
            // ==================================================

            window.GCMS = window.GCMS || {};

            window.GCMS.formatDate = formatDate;

            window.GCMS.toInputDate = toInputDate;


            // ==================================================
            // 6. INITIALIZE SINGLE DATE INPUT
            // ==================================================

            function initInput(el) {


                if (!el) {
                    return;
                }


                // Already initialized

                if (el._flatpickr) {
                    return;
                }


                // Opt-out

                if (el.hasAttribute('data-no-flatpickr')) {
                    return;
                }


                // Only date inputs

                if (el.type !== 'date') {
                    return;
                }

                var fieldIdentity = [el.id, el.name, el.className].join(' ');
                if (/hearing[\s_-]*date/i.test(fieldIdentity) && !el.disabled) {
                    var now = new Date();
                    var today = now.getFullYear() + '-' +
                        pad(now.getMonth() + 1) + '-' +
                        pad(now.getDate());

                    if (!el.min || el.min < today) {
                        el.min = today;
                    }
                }


                // Flatpickr options

                var opts = {

                    dateFormat: VALUE_FORMAT,

                    altInput: true,

                    altFormat: DISPLAY_FORMAT,

                    allowInput: el.getAttribute('data-allow-input') !== 'false',

                    disableMobile: true,

                    monthSelectorType: 'dropdown'

                };


                // Min Date

                if (el.min) {

                    opts.minDate = el.min;

                }


                // Max Date

                if (el.max) {

                    opts.maxDate = el.max;

                }


                // Initialize Flatpickr

                var fp = window.flatpickr(el, opts);


                // Bootstrap look + Disabled / Readonly sync

                if (fp && fp.altInput) {

                    fp.altInput.classList.add('form-control', 'gcms-date-input');

                    fp.altInput.placeholder = 'DD/MM/YYYY';

                    fp.altInput.disabled = el.disabled;

                    fp.altInput.readOnly =
                        el.readOnly || el.getAttribute('data-allow-input') === 'false';

                }

            }


            // ==================================================
            // 7. INITIALIZE ALL DATE INPUTS
            // ==================================================

            function initAll(root) {


                var scope = root && root.querySelectorAll
                    ? root
                    : document;


                // Root itself

                if (
                    scope.matches &&
                    scope.matches('input[type="date"]')
                ) {

                    initInput(scope);

                }


                // Child date inputs

                scope.querySelectorAll(
                    'input[type="date"]'
                ).forEach(function (el) {

                    initInput(el);

                });

            }


            // ==================================================
            // 8. JQUERY .VAL() PATCH
            // ==================================================
            // Example:
            // $('#InstitutionDate').val('2026-01-23');
            //
            // Flatpickr display automatically update hoga.

            if ($ && $.fn && !$.fn._gcmsValPatched) {


                var originalVal = $.fn.val;

                /**
                 * @param {string|number|string[]|null|undefined|((this: HTMLElement, index: number, currentValue: string) => string|number|string[]|null|undefined)} [v]
                 */
                $.fn.val = function (v) {


                    // Getter

                    if (arguments.length === 0) {

                        return originalVal.apply(this, arguments);

                    }


                    // Setter

                    var result = originalVal.apply(this, arguments);


                    if (typeof v !== 'function') {


                        this.each(function () {


                            if (this._flatpickr) {


                                var s = v == null
                                    ? ''
                                    : String(v);


                                var m = /^\d{4}-\d{2}-\d{2}/.exec(s);


                                this._flatpickr.setDate(

                                    m
                                        ? m[0]
                                        : (s === '' ? null : s),

                                    false

                                );

                            }

                        });

                    }


                    return result;

                };


                $.fn._gcmsValPatched = true;

            }


            // ==================================================
            // 9. DYNAMIC INPUTS + ATTRIBUTE OBSERVER
            // ==================================================

            var observer = new MutationObserver(function (mutations) {


                mutations.forEach(function (mu) {


                    // New elements added

                    if (mu.type === 'childList') {


                        mu.addedNodes.forEach(function (node) {


                            if (node.nodeType === 1) {

                                initAll(node);

                            }

                        });

                    }


                    // Disabled / Readonly changes

                    else if (
                        mu.type === 'attributes' &&
                        mu.target._flatpickr &&
                        mu.target._flatpickr.altInput
                    ) {


                        var target = mu.target;

                        var altInput =
                            target._flatpickr.altInput;


                        altInput.disabled = target.disabled;

                        altInput.readOnly =
                            target.readOnly || target.getAttribute('data-allow-input') === 'false';

                    }

                });

            });


            // ==================================================
            // 10. START DATE HANDLING
            // ==================================================

            function start() {


                // Initialize existing date inputs

                initAll(document);


                // Watch dynamically added elements

                observer.observe(document.body, {

                    childList: true,

                    subtree: true,

                    attributes: true,

                    attributeFilter: [

                        'disabled',

                        'readonly'

                    ]

                });


                console.log(
                    'GCMS Common Date Initialized Successfully.'
                );

            }


            // ==================================================
            // 11. DOM READY
            // ==================================================

            if (document.readyState === 'loading') {

                document.addEventListener(
                    'DOMContentLoaded',
                    start
                );

            }

            else {

                start();

            }


        })(window, document, window.jQuery);

    };


    // ==================================================
    // 12. START WAITING
    // ==================================================

    waitForFlatpickr(50);


})(window, document);
