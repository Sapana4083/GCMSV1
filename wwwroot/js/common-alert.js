// ============================================
// COMMON BOOTSTRAP ALERT
// ============================================

// let alertTimer;

// function showBootstrapAlert(type, message) {

//     clearTimeout(alertTimer);

//     const alertHtml = `
//         <div class="alert alert-${type} alert-dismissible fade show shadow-sm"
//              role="alert">
//             <strong>${type === "success" ? "Success!" : "Notice!"}</strong>
//             <span class="alert-message"></span>
//             <button type="button" class="btn-close"
//                     data-bs-dismiss="alert"
//                     aria-label="Close"></button>
//         </div>
//     `;

//     const alertElement = $(alertHtml);

//     alertElement.find(".alert-message").text(message);

//     $("#alertContainer").empty().append(alertElement);

//     Automatically hide after 5 seconds
//     alertTimer = setTimeout(function () {

//         alertElement.fadeOut(300, function () {
//             $(this).remove();
//         });

//     }, 5000);

//     Scroll to alert
//     $("html, body").animate({
//         scrollTop: $("#alertContainer").offset().top - 100
//     }, 300);
// }


/*!
 * GCMS common alert modal (Bootstrap 5)
 *
 * GCMS.alert("message");
 * GCMS.alert("message", "success");                 // success | error | warning | info
 * GCMS.alert("message", "success", function () { ... });   // OK ke baad chalega
 * GCMS.confirm("message", function () { ... });
 */
(function (window, document) {
    'use strict';

    var TYPES = {
        success: { title: 'Success', icon: 'bi-check-circle-fill', color: '#198754' },
        error: { title: 'Error', icon: 'bi-x-circle-fill', color: '#dc3545' },
        warning: { title: 'Warning', icon: 'bi-exclamation-triangle-fill', color: '#ffc107' },
        info: { title: 'Information', icon: 'bi-info-circle-fill', color: '#0d6efd' }
    };

    var MODAL_ID = 'gcmsAlertModal';
    var modalEl = null;
    var bsModal = null;
    var pendingCallback = null;
    var confirmCallback = null;

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // Server se aaya "<br/>" newline ban jaata hai, baaki sab escape
    function toHtml(message) {
        return esc(String(message == null ? '' : message).replace(/<br\s*\/?>/gi, '\n'))
            .replace(/\n/g, '<br/>');
    }

    function build() {
        if (document.getElementById(MODAL_ID)) {
            modalEl = document.getElementById(MODAL_ID);
            return;
        }

        var wrap = document.createElement('div');
        wrap.innerHTML =
            '<div class="modal fade" id="' + MODAL_ID + '" tabindex="-1" aria-hidden="true" data-bs-backdrop="static" style="z-index:2000;">' +
            '  <div class="modal-dialog modal-dialog-centered">' +
            '    <div class="modal-content">' +
            '      <div class="modal-header py-2">' +
            '        <h5 class="modal-title d-flex align-items-center gap-2">' +
            '          <i class="bi gcms-alert-icon"></i><span class="gcms-alert-title"></span>' +
            '        </h5>' +
            '        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>' +
            '      </div>' +
            '      <div class="modal-body gcms-alert-body" style="word-break:break-word;"></div>' +
            '      <div class="modal-footer py-2">' +
            '        <button type="button" class="btn btn-secondary gcms-alert-cancel" data-bs-dismiss="modal" style="display:none;">Cancel</button>' +
            '        <button type="button" class="btn btn-primary gcms-alert-ok">OK</button>' +
            '      </div>' +
            '    </div>' +
            '  </div>' +
            '</div>';

        document.body.appendChild(wrap.firstChild);
        modalEl = document.getElementById(MODAL_ID);

        modalEl.querySelector('.gcms-alert-ok').addEventListener('click', function () {
            if (typeof confirmCallback === 'function') {
                pendingCallback = confirmCallback;
                confirmCallback = null;
            }
            bsModal.hide();
        });

        // Run callbacks after the modal closes; confirm callbacks reach here only after OK.
        modalEl.addEventListener('hidden.bs.modal', function () {
            var cb = pendingCallback;
            pendingCallback = null;
            confirmCallback = null;
            if (typeof cb === 'function') cb();
        });
    }

    function show(message, type, callback, isConfirm) {
        build();

        if (typeof bootstrap === 'undefined' || !bootstrap.Modal) {
            // Bootstrap na ho to native fallback
            window.alert(String(message).replace(/<br\s*\/?>/gi, '\n'));
            if (typeof callback === 'function') callback();
            return;
        }

        var t = TYPES[type] || TYPES.info;

        var icon = modalEl.querySelector('.gcms-alert-icon');
        icon.className = 'bi gcms-alert-icon ' + t.icon;
        icon.style.color = t.color;

        modalEl.querySelector('.gcms-alert-title').textContent = isConfirm ? 'Confirm' : t.title;
        modalEl.querySelector('.gcms-alert-body').innerHTML = toHtml(message);
        modalEl.querySelector('.gcms-alert-cancel').style.display = isConfirm ? '' : 'none';

        if (isConfirm) {
            confirmCallback = callback;
            pendingCallback = null;
        } else {
            pendingCallback = callback;
            confirmCallback = null;
        }

        bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
        bsModal.show();
    }

    window.GCMS = window.GCMS || {};

    window.GCMS.alert = function (message, type, callback) {
        // GCMS.alert("msg", function(){}) bhi chalega
        if (typeof type === 'function') { callback = type; type = 'info'; }
        show(message, type || 'info', callback, false);
    };

    window.GCMS.confirm = function (message, onYes) {
        show(message, 'warning', onYes, true);
    };

    window.GCMS.alertMessages = function (messages) {
        var index = 0;

        function showNext() {
            if (!Array.isArray(messages) || index >= messages.length) return;

            var item = messages[index++];
            window.GCMS.alert(item.message, item.type, showNext);
        }

        showNext();
    };

})(window, document);   