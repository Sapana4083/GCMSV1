// @ts-nocheck
        $(document).ready(function () {

            var DEFAULT_UPLOAD_TEXT = 'Drop files here or click to upload';
            var MAX_BYTES = 1 * 1024 * 1024; // 1 MB

            var $caseType = $('#CaseTypeId');
            var $caseNoHidden = $('#CaseNo');
            var $caseRegId = $('#CaseRegId');
            var $select = $('#caseNoSearchSelect');
            var $display = $('#caseNoDisplay');
            var $displayText = $display.find('span');
            var $searchInput = $('#caseNoSearchInput');
            var $options = $('#caseNoOptions');
            var $uploadText = $('#uploadText');

            var caseNoRows = [];
            var searchTimer = null;
            var requestSeq = 0;

            // ---------- Helpers ----------
            function esc(v) {
                return String(v == null ? '' : v)
                    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
            }

            function todayLocal() {
                var d = new Date();
                return d.getFullYear() + '-' +
                    String(d.getMonth() + 1).padStart(2, '0') + '-' +
                    String(d.getDate()).padStart(2, '0');
            }

            function warn(msg) {
                GCMS.alert(msg, 'warning');
            }

            // ---------- Stay Date toggle ----------
            function toggleStayDate() {
                var on = $('#StayCheck').is(':checked');
                $('#StayDate').prop('disabled', !on);
                if (!on) $('#StayDate').val('');
            }

            toggleStayDate();
            $('#StayCheck').on('change', toggleStayDate);

            // ---------- Case No search dropdown ----------
            function resetCaseNos() {
                $options.empty();
                caseNoRows = [];
                $caseRegId.val('');
                $caseNoHidden.val('');
                $displayText.text('Select an option');
                $display.removeClass('has-value');
                $('#CaseDetails').val('');
            }

            function renderCaseNoOptions(rows) {
                $options.empty();

                if (!rows.length) {
                    $options.html('<li class="case-search-empty">No case found</li>');
                    return;
                }

                $.each(rows, function (i, row) {
                    var caseNo = row.text || row.value || '';
                    $('<li class="case-search-option"></li>')
                        .text(caseNo)
                        .attr('data-case-no', caseNo)
                        .attr('data-case-reg-id', row.caseRegId || '')
                        .appendTo($options);
                });
            }

            function loadCaseNos() {
                var caseTypeId = $caseType.val();
                var manualCaseNo = $.trim($searchInput.val());

                caseNoRows = [];

                if (!caseTypeId) {
                    $options.html('<li class="case-search-empty">Select Case Type first</li>');
                    return;
                }

                $options.html('<li class="case-search-empty">Loading...</li>');

                var mySeq = ++requestSeq;

                $.getJSON('/CaseFeedback/GetCaseNos', { caseTypeId: caseTypeId, manualCaseNo: manualCaseNo })
                    .done(function (rows) {
                        if (mySeq !== requestSeq) return;   // purani request ignore
                        caseNoRows = rows || [];
                        renderCaseNoOptions(caseNoRows);
                    })
                    .fail(function () {
                        if (mySeq !== requestSeq) return;
                        caseNoRows = [];
                        $options.html('<li class="case-search-empty">Failed to load case no</li>');
                    });
            }

            function openCaseNoSearch() {
                $select.addClass('open');
                setTimeout(function () { $searchInput.trigger('focus'); }, 0);

                if ($caseType.val() && !caseNoRows.length) {
                    loadCaseNos();
                }
            }

            // Case No select -> details bharo
            function selectCaseNo(caseNo, caseRegId) {
                $caseNoHidden.val(caseNo || '');
                $caseRegId.val(caseRegId || '');
                $displayText.text(caseNo || 'Select an option');
                $display.toggleClass('has-value', Boolean(caseNo));
                $select.removeClass('open');

                var $details = $('#CaseDetails');
                $details.val('');

                if (!caseRegId) return;

                $.getJSON('/CaseFeedback/GetCaseDetails', { caseId: caseRegId })
                    .done(function (d) {
                        if (!d || !d.found) return;

                        $details.val(d.details || '');

                        if (d.casePurposeId) $('#ReviseCasePurposeId').val(d.casePurposeId);

                        // Purani hearing date prefill nahi karte (past date allowed nahi hai)
                        if (d.hearingDate && d.hearingDate >= todayLocal()) {
                            $('#NextHearingDate').val(d.hearingDate);
                        }
                    })
                    .fail(function () {
                        warn('Unable to load case details.');
                    });
            }

            $caseType.on('change', function () {
                $searchInput.val('');
                resetCaseNos();
            });

            $display.on('click', openCaseNoSearch);

            $searchInput.on('input', function () {
                // Typed value se match ho to caseRegId set karo
                var typed = $.trim($searchInput.val()).toLowerCase();
                var found = null;
                $.each(caseNoRows, function (i, r) {
                    if (String(r.text || r.value || '').toLowerCase() === typed) { found = r; return false; }
                });
                $caseRegId.val(found ? (found.caseRegId || '') : '');

                clearTimeout(searchTimer);
                searchTimer = setTimeout(loadCaseNos, 300);
            });

            $options.on('click', '.case-search-option', function () {
                selectCaseNo($(this).attr('data-case-no') || '', $(this).attr('data-case-reg-id') || '');
            });

            $(document).on('click', function (e) {
                if (!$select.is(e.target) && $select.has(e.target).length === 0) {
                    $select.removeClass('open');
                }
            });

            // ---------- PDF upload (sirf PDF, max 1 MB) ----------
            $('#UploadFiles').on('change', function () {
                var files = this.files ? Array.prototype.slice.call(this.files) : [];

                var notPdf = files.some(function (f) {
                    return f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf');
                });

                if (notPdf) {
                    warn('Only PDF files are allowed.');
                    $(this).val('');
                    $uploadText.text(DEFAULT_UPLOAD_TEXT);
                    return;
                }

                if (files.some(function (f) { return f.size > MAX_BYTES; })) {
                    warn('File size must not exceed 1 MB.');
                    $(this).val('');
                    $uploadText.text(DEFAULT_UPLOAD_TEXT);
                    return;
                }

                $uploadText.text(files.length === 1 ? files[0].name : DEFAULT_UPLOAD_TEXT);
            });

            // ---------- Submit: Next Hearing Date aaj ya future ----------
            $('#caseFeedbackForm').on('submit', function (e) {
                var next = $('#NextHearingDate').val();

                if (next && next < todayLocal()) {
                    e.preventDefault();
                    warn('Next Hearing Date cannot be a past date. Please select today or a future date.');
                    $('#NextHearingDate').trigger('focus');
                }
            });

            // ---------- New (reset) ----------
            $('#btnNew').on('click', function () {
                setTimeout(function () {
                    $uploadText.text(DEFAULT_UPLOAD_TEXT);
                    $searchInput.val('');
                    resetCaseNos();
                    toggleStayDate();
                }, 0);
            });
        });
    