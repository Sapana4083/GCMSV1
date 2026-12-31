// @ts-nocheck
        $(document).ready(function () {

            // ============================================
            // 1. SERVER DATA
            // ============================================

            var caseDecisionConfig = JSON.parse(document.getElementById("caseDecisionConfig").textContent);
            var memberOpts = caseDecisionConfig.memberOpts;
            var prefill = caseDecisionConfig.prefill;

            var emptyOpt = '<option value="">Select an option</option>';

            // ============================================
            // 2. COMMON HELPERS
            // ============================================

            function getVal(selector) {
                var value = $(selector).val();
                if (value == null) return '';
                return Array.isArray(value) ? value.join(',') : String(value);
            }

            function esc(value) {
                return String(value == null ? '' : value)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            }

            // Local date yyyy-MM-dd (toISOString UTC deta hai, India me din badal sakta hai)
            function todayLocal() {
                var d = new Date();
                return d.getFullYear() + '-' +
                    String(d.getMonth() + 1).padStart(2, '0') + '-' +
                    String(d.getDate()).padStart(2, '0');
            }

            function warn(message) {
                GCMS.alert(message, 'warning');
            }

            function fail(message) {
                GCMS.alert(message, 'error');
            }

            // ============================================
            // 3. QUILL EDITOR (load na ho to baaki page chale)
            // ============================================

            var quill = null;

            if (typeof window.Quill !== 'undefined') {

                quill = new window.Quill('#editor', {
                    theme: 'snow',
                    modules: {
                        toolbar: [
                            ['bold', 'italic', 'underline', 'strike'],
                            [{ script: 'sub' }, { script: 'super' }],
                            [{ list: 'ordered' }, { list: 'bullet' }],
                            [{ indent: '-1' }, { indent: '+1' }],
                            [{ align: [] }],
                            [{ font: [] }, { size: ['small', false, 'large', 'huge'] }],
                            [{ color: [] }, { background: [] }],
                            ['link', 'image', 'video'],
                            ['clean']
                        ],
                        history: { delay: 1000, maxStack: 100, userOnly: true }
                    }
                });

            } else {
                console.error('Quill library is not loaded.');
                warn('Editor library not found. Decision content will not be saved.');
            }

            function getContent() {
                if (!quill) return '';
                return quill.getText().trim() === '' ? '' : quill.root.innerHTML;
            }

            // ============================================
            // 4. SELECT2 INITIALIZATION
            // ============================================

            // ============================================
            // 5. LOAD CASE NUMBERS
            // ============================================

            function loadCaseNos(typeId, done) {

                $('#CaseNo').html(emptyOpt).val('').trigger('change.select2');

                if (!typeId) {
                    if (typeof done === 'function') done();
                    return;
                }

                $('#caseNoLoader').show();
                $('#CaseNo').prop('disabled', true);

                $.getJSON('/CaseDecision/GetCaseNos', { caseTypeId: typeId })
                    .done(function (rows) {

                        var html = emptyOpt;

                        if (Array.isArray(rows)) {
                            $.each(rows, function (index, row) {
                                html += '<option value="' + esc(row.value) +
                                    '" data-regid="' + esc(row.caseRegId || '') +
                                    '">' + esc(row.text) + '</option>';
                            });
                        }

                        $('#CaseNo').html(html);
                    })
                    .fail(function (xhr) {
                        console.error(xhr.responseText);
                        fail('Failed to load case numbers.');
                    })
                    .always(function () {
                        $('#caseNoLoader').hide();
                        $('#CaseNo').prop('disabled', false).trigger('change.select2');
                        if (typeof done === 'function') done();
                    });
            }

            // ============================================
            // 6. CASE TYPE CHANGE
            // ============================================

            $('#CaseTypeId').on('change', function () {
                $('#OriginalPurpose, #AppellantName, #MCaseNo').val('');
                loadCaseNos(getVal('#CaseTypeId'), null);
            });

            // ============================================
            // 7. CASE NUMBER CHANGE
            // ============================================

            $('#CaseNo').on('change', function () {

                $('#OriginalPurpose, #AppellantName').val('');

                var caseNo = getVal('#CaseNo');
                $('#MCaseNo').val(caseNo);

                var regId = String($('#CaseNo option:selected').attr('data-regid') || '');

                if (!caseNo || !regId) return;

                $.getJSON('/CaseDecision/GetCaseInfo', { caseRegId: regId })
                    .done(function (data) {
                        if (!data) return;
                        $('#AppellantName').val(data.appellantName || '');
                        $('#OriginalPurpose').val(data.originalPurpose || '');
                    })
                    .fail(function (xhr) {
                        console.error('Case information error:', xhr.responseText);
                    });
            });

            // ============================================
            // 8. FILE UPLOAD
            // ============================================

            $('#UploadFile').on('change', function () {
                var file = this.files && this.files.length > 0 ? this.files[0] : null;
                $('#FileUploaded').val(file ? file.name : '');
            });

            // ============================================
            // 9. MEMBER GRID
            // ============================================

            function memberOptions() {
                var html = emptyOpt;
                $.each(memberOpts, function (index, option) {
                    html += '<option value="' + esc(option.value) + '">' +
                        esc(option.text) + '</option>';
                });
                return html;
            }

            function renumber() {
                $('#memberRows tr').each(function (index) {
                    $(this).find('.row-sno').text(index + 1);
                });
            }

            function addMemberRow() {

                var row = $(
                    '<tr>' +
                    '<td><input type="checkbox" class="row-check"></td>' +
                    '<td class="row-sno"></td>' +
                    '<td><select class="row-member form-select">' + memberOptions() + '</select></td>' +
                    '</tr>'
                );

                $('#memberRows').append(row);
                GCMS.initSelect2(row);
                renumber();
            }

            $('#btnAddRow').on('click', function (event) {
                event.preventDefault();

                var lastRow = $('#memberRows tr:last-child .row-member');

                if (lastRow.length && !String(lastRow.val() || '')) {
                    warn('Please select a member in the current row first.');
                    return;
                }

                addMemberRow();
            });

            $('#btnDeleteRow').on('click', function (event) {
                event.preventDefault();

                $('#memberRows .row-check:checked').closest('tr').remove();

                if ($('#memberRows tr').length === 0) addMemberRow();

                $('#chkAll').prop('checked', false);
                renumber();
            });

            $('#chkAll').on('change', function () {
                $('#memberRows .row-check').prop('checked', $(this).is(':checked'));
            });

            // ============================================
            // 10. SUBMIT
            // ============================================

            $('#btnSubmit').on('click', function (event) {

                event.preventDefault();

                if (!getVal('#CaseTypeId')) {
                    warn('Case Type is required.');
                    return;
                }

                if (!getVal('#CaseNo')) {
                    warn('Case No is required.');
                    return;
                }

                // Decision Date: required + aaj ya future
                var decisionDate = getVal('#DecisionDate');

                if (!decisionDate) {
                    warn('Decision Date is required.');
                    return;
                }
                else if (decisionDate < todayLocal()) {
                    warn('Decision Date cannot be a past date.');
                    return;
                }

                // Member IDs
                var memberIds = [];

                $('.row-member').each(function () {
                    var value = String($(this).val() || '');
                    if (value) {
                        var id = Number(value);
                        if (Number.isFinite(id) && id > 0) memberIds.push(id);
                    }
                });

                // FormData
                var fd = new FormData();

                fd.append('CaseTypeId', getVal('#CaseTypeId'));
                fd.append('CaseTypeName', $('#CaseTypeId option:selected').text());
                fd.append('CaseNo', getVal('#CaseNo'));
                fd.append('CaseRegId', String($('#CaseNo option:selected').attr('data-regid') || ''));
                fd.append('AppellantName', getVal('#AppellantName'));
                fd.append('OriginalPurpose', getVal('#OriginalPurpose'));
                fd.append('DecisionPurposeId', getVal('#DecisionPurposeId'));
                fd.append('DecisionDate', decisionDate);
                fd.append('DecisionContent', getContent());
                fd.append('DecisionSummary', getVal('#DecisionSummary'));
                fd.append('membersJson', JSON.stringify(memberIds));

                var uploadElement = document.getElementById('UploadFile');

                if (uploadElement && uploadElement.files && uploadElement.files.length > 0) {
                    var file = uploadElement.files[0];
                    fd.append('UploadFile', file, file.name);
                }

                var token = String($('input[name="__RequestVerificationToken"]').val() || '');

                if (!token) {
                    fail('Security token not found. Please refresh the page.');
                    return;
                }

                var submitButton = $('#btnSubmit');
                submitButton.prop('disabled', true);

                $.ajax({
                    url: '/CaseDecision/Save',
                    type: 'POST',
                    data: fd,
                    processData: false,
                    contentType: false,
                    headers: { RequestVerificationToken: token },

                    success: function (response) {
                        if (response.success) {
                            GCMS.alert(response.message || 'Saved successfully.', 'success', function () {
                                resetForm();
                            });
                        } else {
                            fail(response.message || 'Save failed.');
                        }
                    },

                    error: function (xhr) {
                        console.error('Save Error:', xhr.responseText);

                        var message = xhr.responseJSON && xhr.responseJSON.message
                            ? xhr.responseJSON.message
                            : 'Save failed due to a network or server error.';

                        fail(message);
                    },

                    complete: function () {
                        submitButton.prop('disabled', false);
                    }
                });
            });

            // ============================================
            // 11. RESET FORM
            // ============================================

            function resetForm() {

                $('#CaseTypeId, #DecisionPurposeId').val('').trigger('change.select2');

                $('#CaseNo').html(emptyOpt).val('').trigger('change.select2');

                $(
                    '#DecisionDate, #OriginalPurpose, #AppellantName,' +
                    '#FileUploaded, #MCaseNo, #DecisionSummary, #UploadFile'
                ).val('');

                if (quill) quill.setText('');

                $('#memberRows').empty();
                $('#chkAll').prop('checked', false);

                addMemberRow();
                clearErrors();
            }

            $('#btnNew').on('click', function (event) {
                event.preventDefault();
                resetForm();
            });

            // ============================================
            // 12. PREFILL (Pending Decision page se)
            // ============================================

            function applyPrefill() {

                if (!prefill || !prefill.caseTypeId) return;

                var caseTypeId = String(prefill.caseTypeId);

                $('#CaseTypeId').val(caseTypeId).trigger('change.select2');

                loadCaseNos(caseTypeId, function () {

                    var prefillCaseNo = String(prefill.caseNo || '').trim();
                    var prefillRegId = String(prefill.caseRegId || '');

                    var target = $('#CaseNo option').filter(function () {
                        var option = $(this);
                        var optionValue = String(option.val() || '').trim();
                        var optionRegId = String(option.attr('data-regid') || '');

                        return (
                            (prefillCaseNo !== '' && optionValue === prefillCaseNo) ||
                            (prefillRegId !== '' && optionRegId === prefillRegId)
                        );
                    }).first();

                    if (target.length) {
                        $('#CaseNo').val(String(target.val() || '')).trigger('change.select2');
                        $('#CaseNo').trigger('change');
                    }

                    $('#AppellantName').val(prefill.appellantName || '');
                    $('#OriginalPurpose').val(prefill.originalPurpose || '');
                    $('#MCaseNo').val(prefill.caseNo || '');
                });
            }

            // ============================================
            // 13. PAGE INITIALIZATION
            // ============================================

            addMemberRow();
            applyPrefill();

        });
    