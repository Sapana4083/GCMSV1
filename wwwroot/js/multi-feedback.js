/// <reference path="./gcms.d.ts" />

/** @typedef {{value: number|string, text: string}} FeedbackOption */
/** @typedef {{caseType: string|null, caseNo: string|null, appellantName: string|null}} FetchRow */
/** @typedef {{caseTypeOpts: FeedbackOption[], purposeOpts: FeedbackOption[]}} FeedbackPageOptions */

(function (window, document, $) {
    'use strict';

    var configElement = document.getElementById('multiFeedbackOptions');
    if (!configElement) {
        throw new Error('Multi-feedback page options were not rendered.');
    }

    /** @type {FeedbackPageOptions} */
    var pageOptions = JSON.parse(configElement.textContent || '{}');
    var caseTypeOpts = pageOptions.caseTypeOpts;
    var purposeOpts = pageOptions.purposeOpts;
    var emptyOpt = '<option value="">Select an option</option>';
    var fetchTableInitialized = false;
    var fetchPending = false;

    /** @param {unknown} value */
    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /** @param {string} message */
    function warn(message) {
        window.GCMS.alert(message, 'warning');
    }

    /** @param {string} message */
    function fail(message) {
        window.GCMS.alert(message, 'error');
    }

    /** @param {FeedbackOption[]} list */
    function opts(list) {
        var html = emptyOpt;
        $.each(list, function (index, option) {
            html += '<option value="' + esc(option.value) + '">' + esc(option.text) + '</option>';
        });
        return html;
    }

    /** @param {JQuery} $select */
    function initSelect($select) {
        $select.select2({ width: '100%', placeholder: 'Select an option' });
    }

    /** @param {JQuery} $input */
    function inputValue($input) {
        var value = $input.val();
        return typeof value === 'string' ? value : '';
    }

    function renumber() {
        $('#rows tr').each(function (index) {
            $(this).find('.row-sno').text(Number(index) + 1);
        });
    }

    function token() {
        return inputValue($('input[name="__RequestVerificationToken"]'));
    }

    function addRow() {
        var $row = $(
            '<tr>' +
            '<td><input type="checkbox" class="row-check" /></td>' +
            '<td class="row-sno"></td>' +
            '<td><select class="row-type form-select">' + opts(caseTypeOpts) + '</select></td>' +
            '<td>' +
            '<select class="row-caseNo form-select">' + emptyOpt + '</select>' +
            '<div class="row-loader text-muted small mt-1" style="display:none;">' +
            '<span class="spinner-border spinner-border-sm me-1"></span>Loading...</div>' +
            '</td>' +
            '<td><input type="text" class="row-appellant form-control" readonly /></td>' +
            '<td><select class="row-purpose form-select">' + opts(purposeOpts) + '</select></td>' +
            '</tr>'
        );

        $('#rows').append($row);
        initSelect($row.find('.row-type'));
        initSelect($row.find('.row-caseNo'));
        initSelect($row.find('.row-purpose'));
        renumber();

        var $type = $row.find('.row-type');
        var $caseNo = $row.find('.row-caseNo');
        var $loader = $row.find('.row-loader');
        var $appellant = $row.find('.row-appellant');

        $type.on('change', function () {
            $caseNo.html(emptyOpt).val('').trigger('change.select2');
            $appellant.val('');

            var typeId = inputValue($type);
            if (!typeId) return;

            $loader.show();
            $caseNo.prop('disabled', true);

            $.getJSON('/MultiFeedback/GetCaseNos', { caseTypeId: typeId })
                .done(function (rows) {
                    var html = emptyOpt;
                    $.each(rows || [], function (index, item) {
                        html += '<option value="' + esc(item.value) + '">' + esc(item.text) + '</option>';
                    });
                    $caseNo.html(html);
                })
                .fail(function () {
                    fail('Failed to load case numbers.');
                })
                .always(function () {
                    $loader.hide();
                    $caseNo.prop('disabled', false).trigger('change.select2');
                });
        });

        $caseNo.on('change', function () {
            $appellant.val('');

            var caseNo = inputValue($caseNo);
            if (!caseNo) return;

            $.getJSON('/MultiFeedback/GetAppellant', {
                caseNo: caseNo,
                caseTypeId: inputValue($type)
            }).done(function (data) {
                $appellant.val((data && data.appellantName) || '');
            });
        });
    }

    function destroyFetchTable() {
        if (!fetchTableInitialized) return;

        $('#tblFetchResults').DataTable().clear().destroy();
        fetchTableInitialized = false;
    }

    $('#btnAddRow').on('click', function () {
        var $lastRow = $('#rows tr:last-child');

        if ($lastRow.length &&
            (!inputValue($lastRow.find('.row-type')) || !inputValue($lastRow.find('.row-caseNo')))) {
            warn('Please complete the current row first.');
            return;
        }

        addRow();
    });

    $('#btnDeleteRow').on('click', function () {
        $('#rows .row-check:checked').closest('tr').remove();

        if ($('#rows tr').length === 0) addRow();

        $('#chkAll').prop('checked', false);
        renumber();
    });

    $('#chkAll').on('change', function () {
        $('#rows .row-check').prop('checked', $(this).is(':checked'));
    });

    $('#btnSubmit').on('click', function () {
        var hearingDate = inputValue($('#HearingDate'));
        var nextHearingDate = inputValue($('#NextHearingDate'));

        if (!hearingDate) {
            warn('Hearing Date is required.');
            return;
        }
        if (!nextHearingDate) {
            warn('Next Hearing Date is required.');
            return;
        }
        if (nextHearingDate < ($('#NextHearingDate').attr('min') || '')) {
            warn('Next Hearing Date must be after today.');
            return;
        }

        /** @type {Array<{caseTypeId: number, caseNo: string, appellantName: string, purposeId: number}>} */
        var rows = [];
        /** @type {Record<string, boolean>} */
        var seen = {};
        var problem = '';

        $('#rows tr').each(function (index) {
            var $row = $(this);
            var typeId = inputValue($row.find('.row-type'));
            var caseNo = inputValue($row.find('.row-caseNo'));
            var purpose = inputValue($row.find('.row-purpose'));
            var appellant = inputValue($row.find('.row-appellant'));

            if (!typeId && !caseNo && !purpose) return;

            var rowNumber = Number(index) + 1;
            if (!typeId || !caseNo || !appellant || !purpose) {
                problem = 'Row ' + rowNumber + ': Case Type, Case No and Purpose are required.';
                return false;
            }

            var key = typeId + '|' + caseNo;
            if (seen[key]) {
                problem = 'Row ' + rowNumber + ': Case ' + caseNo + ' is added more than once.';
                return false;
            }
            seen[key] = true;

            rows.push({
                caseTypeId: parseInt(typeId, 10),
                caseNo: caseNo,
                appellantName: appellant,
                purposeId: parseInt(purpose, 10)
            });
        });

        if (problem) {
            warn(problem);
            return;
        }
        if (rows.length === 0) {
            warn('At least one feedback row is required.');
            return;
        }

        $('#btnSubmit').prop('disabled', true);
        $.ajax({
            url: '/MultiFeedback/Save',
            type: 'POST',
            contentType: 'application/json',
            headers: { RequestVerificationToken: token() },
            data: JSON.stringify({
                hearingDate: hearingDate,
                nextHearingDate: nextHearingDate,
                rows: rows
            }),
            success: function (result) {
                if (result.success) {
                    window.GCMS.alert(result.message, 'success', resetForm);
                } else {
                    fail(result.message || 'Save failed.');
                }
            },
            error: function () {
                fail('Save failed due to a network or server error.');
            },
            complete: function () {
                $('#btnSubmit').prop('disabled', false);
            }
        });
    });

    function fetchByHearingDate(hearingDate) {
        if (!hearingDate) {
            warn('Hearing Date is required.');
            return;
        }
        if (fetchPending) return;

        window.GCMS.confirm('All cases of this hearing date will be saved. Continue?', function () {
            fetchPending = true;
            $('#HearingDate').prop('disabled', true);
            $('#hearingDateHelp').text('Fetching and saving cases...');
            $.ajax({
                url: '/MultiFeedback/FetchByDate',
                type: 'POST',
                data: { hearingDate: hearingDate, __RequestVerificationToken: token() },
                success: function (result) {
                    if (!result.success) {
                        warn(result.message || 'No cases found.');
                        return;
                    }

                    destroyFetchTable();

                    var html = '';
                    $.each(result.rows, function (index, row) {
                        html += '<tr><td>' + (Number(index) + 1) + '</td><td>' + esc(row.caseType) +
                            '</td><td>' + esc(row.caseNo) + '</td><td>' + esc(row.appellantName) + '</td></tr>';
                    });

                    $('#fetchRows').html(html);
                    $('#fetchTitle').text('- Update ID ' + result.updateId + ' (' + result.rows.length + ' cases)');
                    $('#fetchResultWrap').show();

                    $('#tblFetchResults').DataTable({
                        responsive: true,
                        autoWidth: false,
                        order: [[0, 'asc']]
                    });
                    fetchTableInitialized = true;

                    window.GCMS.alert(result.message, 'success');
                },
                error: function () {
                    fail('Request failed.');
                },
                complete: function () {
                    fetchPending = false;
                    $('#HearingDate').prop('disabled', false);
                    $('#hearingDateHelp').text('Selecting a date fetches its cases after confirmation. Past dates are unavailable.');
                }
            });
        });
    }

    $('#HearingDate').on('change', function () {
        var hearingDate = inputValue($(this));
        if (hearingDate) fetchByHearingDate(hearingDate);
    });

    function resetForm() {
        $('#HearingDate').val('');
        $('#NextHearingDate').val('');
        $('#rows').empty();
        destroyFetchTable();
        $('#fetchRows').empty();
        $('#fetchResultWrap').hide();
        $('#chkAll').prop('checked', false);
        addRow();
    }

    $('#btnNew').on('click', resetForm);
    addRow();
})(window, document, window.jQuery);
